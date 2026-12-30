import datetime as dt
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import merge
import publish_local
import runner
import telegram_notify
import windows
from merge import git


class DailyTest(unittest.TestCase):
    def setUp(self):
        self.events = self.enterContext(
            patch.object(telegram_notify, "build_event", return_value="sent")
        )
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.state = self.root / "state"
        self.state.mkdir()
        self.enterContext(patch.object(runner, "STATE", self.state))
        self.repo = self.root / "repo"
        self.repo.mkdir()
        git(self.repo, "init", "-q", "-b", "main")
        git(self.repo, "config", "user.name", "Test")
        git(self.repo, "config", "user.email", "test@example.invalid")
        self.line = self.repo / "client.ts"
        self.line.write_text(
            "layout({\n width: 390,\n fixed: true,\n height: 800 });\n"
        )
        for name in ["package.json", "packages/desktop-bun/package.json"]:
            path = self.repo / name
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_text('{"version":"0.23.0"}')
        tauri = self.repo / merge.TAURI
        tauri.mkdir()
        (tauri / "Cargo.toml").write_text('version = "0.22.4-bun.8"\n')
        (tauri / "Cargo.lock").write_text(
            'name = "paseo-bun-desktop"\nversion = "0.22.4-bun.8"\n'
        )
        (tauri / "tauri.conf.json").write_text('{\n  "version": "0.22.4-bun.8"\n}\n')
        self.commit("base")
        git(self.repo, "switch", "-q", "-c", "0.23.0-tp")
        self.line.write_text(
            "layout({\n width: 390,\n fixed: true,\n height: 844 });\n"
        )
        self.upstream = self.commit("upstream")
        git(self.repo, "switch", "-q", "main")
        self.line.write_text(
            "layout({\n width: 400,\n fixed: true,\n height: 800 });\n"
        )
        self.private = self.commit("fork")

    def commit(self, message):
        git(self.repo, "add", ".")
        git(self.repo, "commit", "-qm", message)
        return git(self.repo, "rev-parse", "HEAD")

    def test_merge_keeps_both_edits_and_fixes_version(self):
        self.assertTrue(merge.integrate(self.repo, self.upstream, "0.23.0-tp"))
        self.assertEqual(
            self.line.read_text(),
            "layout({\n width: 400,\n fixed: true,\n height: 844 });\n",
        )
        self.assertIn(
            'version = "0.23.0"', (self.repo / merge.TAURI / "Cargo.toml").read_text()
        )
        self.assertFalse(merge.integrate(self.repo, self.upstream, "0.23.0-tp"))
        self.assertEqual(git(self.repo, "status", "--porcelain"), "")

    def test_competing_edit_blocks(self):
        self.line.write_text(
            "layout({\n width: 400,\n fixed: true,\n height: 600 });\n"
        )
        head = self.commit("competing")
        with self.assertRaises(merge.MergeConflict):
            merge.integrate(self.repo, self.upstream, "0.23.0-tp")
        self.assertEqual(git(self.repo, "rev-parse", "HEAD"), head)

    def test_version_conflict(self):
        path = self.repo / "packages/desktop-bun/package.json"
        git(self.repo, "switch", "-q", "0.23.0-tp")
        path.write_text('{\n  "version": "0.23.2"\n}')
        upstream = self.commit("bump upstream")
        git(self.repo, "switch", "-q", "main")
        path.write_text('{\n  "version": "0.23.1"\n}')
        self.commit("bump fork")
        with self.assertRaises(merge.MergeConflict) as error:
            merge.integrate(self.repo, upstream, "0.23.0-tp")
        self.assertEqual(error.exception.paths, ["packages/desktop-bun/package.json"])

    def conflicting_remote(self):
        self.line.write_text(self.line.read_text().replace("800", "600"))
        self.private = self.commit("competing")
        self.setup_remote()
        self.enterContext(
            patch.object(
                telegram_notify,
                "settings",
                return_value={
                    "token": "123:dummy",
                    "chat_id": -100,
                    "message_thread_id": 42,
                },
            )
        )
        return self.enterContext(
            patch.object(telegram_notify.http.client, "HTTPSConnection")
        ).return_value

    def test_conflict_stops_before_build_and_notifies_once(self):
        connection = self.conflicting_remote()
        response = connection.getresponse.return_value
        response.status = 200
        response.read.return_value = b'{"ok":true}'
        for mode in ["check", "verify", "daily", "daily"]:
            with (
                tempfile.TemporaryDirectory(dir=self.root) as root,
                self.assertRaises(merge.MergeConflict),
            ):
                runner.sync(Path(root), self.repo, mode)
            if mode != "daily":
                connection.request.assert_not_called()
        connection.request.assert_called_once()
        args = connection.request.call_args.args
        self.assertEqual(args[:2], ("POST", "/bot123:dummy/sendMessage"))
        payload = json.loads(args[2])
        self.assertEqual((payload["chat_id"], payload["message_thread_id"]), (-100, 42))
        self.assertIn("client.ts", payload["text"])
        self.assertIn(self.upstream[:12], payload["text"])
        self.assertEqual(runner.read("status.json")["telegram"], "already sent")
        self.assertEqual(runner.remote_main(), self.private)
        self.assertEqual(self.line.read_text(), "unsaved user's work")
        runner.sandbox.provision.assert_not_called()
        self.execute.assert_not_called()
        self.release.assert_not_called()
        self.assertFalse(runner.read("baseline.json"))

    def test_new_conflicting_revision_alerts_again(self):
        connection = self.conflicting_remote()
        response = connection.getresponse.return_value
        response.status = 200
        response.read.return_value = b'{"ok":true}'
        with self.assertRaises(merge.MergeConflict):
            self.attempt()
        git(self.repo, "commit", "--allow-empty", "-qm", "new revision")
        git(self.repo, "push", str(self.remote), "main")
        with self.assertRaises(merge.MergeConflict):
            self.attempt()
        self.assertEqual(connection.request.call_count, 2)
        self.assertEqual(runner.read("notified.json")["base"], runner.remote_main())

    def test_delivery_errors_retry_and_keep_credentials_out_of_status(self):
        connection = self.conflicting_remote()
        response = connection.getresponse.return_value
        response.status = 200
        response.read.side_effect = [b'{"ok":false}', b'{"ok":true}']
        connection.request.side_effect = [OSError("123:dummy"), None, None]
        for status in ["delivery failed", "delivery failed", "sent"]:
            with self.assertRaises(merge.MergeConflict):
                self.attempt()
            result = runner.read("status.json")
            self.assertEqual(result["telegram"], status)
            self.assertNotIn("123:dummy", str(result))
        self.assertEqual(runner.remote_main(), self.private)
        self.execute.assert_not_called()

    def test_missing_credential_still_blocks_and_cleans(self):
        connection = self.conflicting_remote()
        telegram_notify.settings.side_effect = FileNotFoundError()
        with (
            patch.object(
                runner,
                "now",
                return_value=dt.datetime(2026, 12, 30, 4, tzinfo=runner.ZONE),
            ),
            patch.dict("os.environ", {"PASEO_SEED": str(self.repo)}),
            patch("sys.argv", ["runner", "daily"]),
            patch.object(runner, "checkout", wraps=runner.checkout) as checkout,
            self.assertRaisesRegex(SystemExit, "Merge blocked"),
        ):
            runner.main()
        self.assertFalse(checkout.call_args.args[0].exists())
        self.assertEqual(
            runner.read("status.json")["telegram"], "credential missing or invalid"
        )
        self.assertFalse(runner.read("completed.json"))
        self.assertFalse(runner.read("notified.json"))
        connection.request.assert_not_called()
        self.assertEqual(runner.remote_main(), self.private)

    def test_message_is_bounded(self):
        text = telegram_notify.message(
            "fork", "branch", "a", "b", ["name\n" + "x" * 800] * 100
        )
        self.assertLess(len(text), 3000)
        self.assertIn("90 more", text)
        self.assertIn("name?", text)

    def test_numeric_tip(self):
        refs = "a refs/heads/0.9.1-bun\nb refs/heads/0.23.0-tp\nc refs/heads/0.23.0-bun-skill\nd refs/heads/main"
        self.assertEqual(merge.tip(refs), ("0.23.0-tp", "b"))

    def setup_remote(self):
        self.remote = self.root / "fork.git"
        runner.run("git", "clone", "-q", "--bare", self.repo, self.remote)
        self.enterContext(patch.object(runner, "ORIGIN", str(self.remote)))
        self.enterContext(patch.object(runner, "UPSTREAM", str(self.repo)))
        self.enterContext(patch.object(runner, "check_private"))
        self.enterContext(
            patch.object(
                runner.shutil,
                "disk_usage",
                return_value=type("Usage", (), {"free": 16 * 1024**3}),
            )
        )
        self.enterContext(patch.object(runner.sandbox, "provision"))
        self.execute = self.enterContext(patch.object(runner.sandbox, "execute"))
        self.assets = self.enterContext(
            patch.object(runner, "artifacts", return_value={})
        )
        self.windows = self.enterContext(
            patch.object(runner, "windows_assets", return_value={})
        )
        self.release = self.enterContext(
            patch.object(runner, "release", return_value="local")
        )
        self.line.write_text("unsaved user's work")

    def attempt(self):
        with tempfile.TemporaryDirectory(dir=self.root) as root:
            runner.sync(Path(root), self.repo, "daily")

    def test_publish_only_after_tests_then_skip(self):
        self.setup_remote()
        self.attempt()
        self.assertEqual(
            [c.args[1] for c in self.execute.call_args_list],
            ["prepare", "build", "verify"],
        )
        self.assertNotEqual(runner.remote_main(), self.private)
        self.assertEqual(self.release.call_args.args[0], runner.remote_main())
        self.assertEqual(self.line.read_text(), "unsaved user's work")
        self.attempt()
        self.release.assert_called_once()
        self.assertEqual(self.execute.call_count, 3)
        self.assertEqual([c.args[0] for c in self.events.call_args_list],
                         ["Building", "Build succeeded"])

    def test_install_retries_after_publication_without_rebuilding(self):
        self.setup_remote()
        (self.state / "auto-install").touch()
        with patch.object(runner, "install_published", side_effect=[RuntimeError("probe failed"), None]) as install:
            with self.assertRaisesRegex(RuntimeError, "probe failed"):
                self.attempt()
            self.assertTrue(runner.read("baseline.json")["install_pending"])
            self.assertEqual(runner.read("status.json")["failed_stage"], "Installing Linux desktop and CLI")
            self.attempt()
            self.assertNotIn("install_pending", runner.read("baseline.json"))
            self.assertEqual(install.call_count, 2)
            install.assert_called_with(runner.remote_main(), "0.23.0", ())
            self.assertTrue(self.events.call_args.kwargs["installed"])
            self.attempt()
            self.assertEqual(install.call_count, 2)
        self.release.assert_called_once()
        self.assertEqual(self.execute.call_count, 3)
        self.assertEqual([c.args[0] for c in self.events.call_args_list],
                         ["Building", "Build failed", "Build succeeded"])

    def test_local_auto_install_uses_verified_linux_assets(self):
        self.setup_local()
        (self.state / "auto-install").touch()
        with patch.object(runner, "install_published") as install:
            publish_local.publish(self.repo, self.bun)
            install.assert_called_once_with(self.private, "0.23.0", self.assets.return_value)
        self.assertFalse(runner.read("baseline.json"))

    def test_build_failure_alert_is_safe_and_preview_is_quiet(self):
        self.setup_remote()
        self.execute.side_effect = [None, None, RuntimeError("private log")]
        with self.assertRaises(RuntimeError):
            self.attempt()
        self.assertEqual([c.args[0] for c in self.events.call_args_list],
                         ["Building", "Build failed"])
        self.assertIn("verify", self.events.call_args.kwargs["step"])
        self.assertNotIn("private log", str(self.events.call_args))
        self.assertEqual(runner.read("status.json")["failed_stage"], "verify")
        self.events.reset_mock()
        with tempfile.TemporaryDirectory(dir=self.root) as root:
            runner.sync(Path(root), self.repo, "check")
        self.events.assert_not_called()

    def test_daily_release_combines_both_platforms_and_cleans_linux_work(self):
        self.setup_remote()

        def linux(source, commit, version):
            path = source / "linux.tar.gz"
            path.write_bytes(b"linux")
            return {path: runner.digest(path)}

        def win(work, repo, commit, version, files):
            self.assertFalse((work.parent / "work").exists())
            self.assertEqual(git(repo, "rev-parse", "HEAD"), commit)
            self.assertEqual(next(iter(files)).read_bytes(), b"linux")
            return {work / "win32.tar.gz": "windows"}

        self.assets.side_effect = linux
        self.windows.side_effect = win
        self.attempt()
        self.assertEqual(
            {p.name for p in self.release.call_args.args[2]},
            {"linux.tar.gz", "win32.tar.gz"},
        )
        self.attempt()
        self.windows.assert_called_once()

    def test_failed_windows_build_blocks_push_and_local_publication(self):
        self.setup_local()
        self.windows.side_effect = RuntimeError("Wine failed")
        with self.assertRaisesRegex(RuntimeError, "Wine failed"):
            self.attempt()
        with self.assertRaisesRegex(RuntimeError, "Wine failed"):
            publish_local.publish(self.repo, self.bun)
        self.assertEqual(runner.remote_main(), self.private)
        self.assertFalse(runner.read("baseline.json"))
        self.release.assert_not_called()

    def test_local_build_includes_windows_archives(self):
        self.setup_local()
        self.assets.return_value = {Path("linux"): "ok"}
        self.windows.return_value = {Path("win32"): "ok"}
        publish_local.publish(self.repo, self.bun)
        self.release.assert_called_once_with(
            self.private, "0.23.0", {Path("linux"): "ok", Path("win32"): "ok"}
        )
        self.assertFalse(self.windows.call_args.args[0].exists())

    def test_windows_runtime_paths_follow_executable(self):
        bundle = f'var __dirname="{windows.STAGE}/node_modules/pino/lib",__filename="{windows.STAGE}/index.js"'
        result = windows.relocate(bundle)
        self.assertNotIn(str(windows.STAGE), result)
        self.assertIn("node_modules/pino/lib", result)
        self.assertEqual(result.count("process.execPath"), 2)
        self.assertNotIn('require("node:path")', result)
        self.assertIn('import paseoWindowsPath from "node:path"', result)
        with self.assertRaisesRegex(ValueError, "temporary host path"):
            windows.relocate(f'other="{windows.STAGE}/unknown"')

    def test_windows_assets_require_matching_provenance_and_checksums(self):
        dist = self.root / "dist"
        bundle = dist / "paseo-bun"
        bundle.mkdir(parents=True)
        for kind in ["build", "desktop"]:
            prefix = "paseo-bun-desktop" if kind == "desktop" else "paseo-bun"
            archive = dist / f"{prefix}-0.23.0-win32-x64-aot.tar.gz"
            archive.write_bytes(b"test")
            checksum = runner.digest(archive).split(":")[1]
            Path(str(archive) + ".sha256").write_text(f"{checksum}  {archive.name}\n")
            metadata = {
                "sourceCommit": self.private,
                "sourceDirty": False,
                "version": "0.23.0",
                "archive": archive.name,
                "platform": "win32",
                "arch": "x64",
                "mode": "native-aot",
                "webUi": True,
                "trim": True,
                "aotInput": "windows-prebundled-javascript",
            }
            if kind == "desktop":
                metadata.update(
                    shell="tauri-v2",
                    uiHost="elysia",
                    desktopTarget="x86_64-pc-windows-gnu",
                )
            (bundle / f"{kind}-info.json").write_text(json.dumps(metadata))
        self.assertEqual(
            len(runner.artifacts(self.root, self.private, "0.23.0", "win32")), 4
        )
        with self.assertRaisesRegex(ValueError, "provenance"):
            runner.artifacts(self.root, self.upstream, "0.23.0", "win32")
        archive.write_bytes(b"broken")
        with self.assertRaisesRegex(ValueError, "Checksum"):
            runner.artifacts(self.root, self.private, "0.23.0", "win32")

    def test_failed_check_blocks_push(self):
        self.setup_remote()
        self.execute.side_effect = [None, None, RuntimeError("failed test")]
        with self.assertRaisesRegex(RuntimeError, "failed test"):
            self.attempt()
        self.assertEqual(runner.remote_main(), self.private)
        self.release.assert_not_called()

    def test_concurrent_push_blocks_release(self):
        self.setup_remote()
        self.assets.side_effect = lambda *_: (
            git(self.remote, "update-ref", "refs/heads/main", self.upstream) or {}
        )
        with self.assertRaisesRegex(RuntimeError, "advanced"):
            self.attempt()
        self.assertEqual(runner.remote_main(), self.upstream)
        self.release.assert_not_called()

    def test_release_retries_after_source_pushed(self):
        self.setup_remote()
        self.release.side_effect = [RuntimeError("network"), "local"]
        with self.assertRaisesRegex(RuntimeError, "network"):
            self.attempt()
        pushed = runner.remote_main()
        self.attempt()
        self.assertEqual(self.release.call_count, 2)
        self.assertEqual(runner.read("baseline.json")["commit"], pushed)

    def test_private_prerelease_uploads_eight_files_and_checks_published_digests(self):
        assets = {
            Path(
                f"{prefix}-0.23.0-{platform}-x64-aot.tar.gz{suffix}"
            ): f"sha256:{platform}-{prefix}-{suffix}"
            for prefix in ["paseo-bun", "paseo-bun-desktop"]
            for platform in ["linux", "win32"]
            for suffix in ["", ".sha256"]
        }
        draft = {
            "target_commitish": self.private,
            "prerelease": True,
            "draft": True,
            "assets": [{"name": p.name, "digest": d} for p, d in assets.items()],
        }
        published = dict(draft, draft=False, html_url="release")
        with (
            patch.object(runner, "release_info", side_effect=[None, draft, published]),
            patch.object(
                runner, "run", return_value=self.private + " refs/tags/example"
            ) as run,
        ):
            self.assertEqual(runner.release(self.private, "0.23.0", assets), "release")
            create, upload, edit, tag = run.call_args_list
            self.assertIn("--prerelease", create.args)
            self.assertIn("--draft", create.args)
            self.assertEqual(set(upload.args[-8:]), set(map(str, assets)))
            self.assertIn("--draft=false", edit.args)
            self.assertEqual(tag.args[0], "git")
        published["assets"] = [
            dict(a, digest="sha256:changed") for a in draft["assets"]
        ]
        with (
            patch.object(runner, "release_info", side_effect=[draft, draft, published]),
            patch.object(runner, "run"),
            self.assertRaisesRegex(RuntimeError, "Published asset digests"),
        ):
            runner.release(self.private, "0.23.0", assets)

    def test_release_stays_draft_on_digest_mismatch(self):
        commit = self.private
        fake = {
            "target_commitish": commit,
            "prerelease": True,
            "draft": True,
            "assets": [{"name": "cli.tar.gz", "digest": "sha256:wrong"}],
        }
        with (
            patch.object(runner, "release_info", side_effect=[None, fake]),
            patch.object(runner, "run") as run,
        ):
            with self.assertRaisesRegex(RuntimeError, "assets do not match"):
                runner.release(
                    commit, "0.23.0", {Path("cli.tar.gz"): "sha256:expected"}
                )
            self.assertEqual(
                [call.args[2] for call in run.call_args_list], ["create", "upload"]
            )

    def test_resume_verified_draft(self):
        commit = self.private
        draft = {
            "target_commitish": commit,
            "prerelease": True,
            "draft": True,
            "assets": [{"name": "cli.tar.gz", "digest": "sha256:expected"}],
        }
        published = dict(draft, draft=False, html_url="local")
        with (
            patch.object(runner, "release_info", side_effect=[draft, draft, published]),
            patch.object(
                runner, "run", return_value=commit + " refs/tags/example"
            ) as run,
        ):
            self.assertEqual(
                runner.release(
                    commit, "0.23.0", {Path("cli.tar.gz"): "sha256:expected"}
                ),
                "local",
            )
            self.assertEqual(
                [call.args[2] for call in run.call_args_list if call.args[0] == "gh"],
                ["upload", "edit"],
            )

    def setup_local(self):
        self.setup_remote()
        git(self.repo, "restore", "client.ts")
        git(self.repo, "remote", "add", "origin", str(self.remote))
        registered = self.root / "checkout"
        registered.write_text(str(self.repo) + "\n")
        self.enterContext(patch.object(publish_local, "CHECKOUT", registered))
        self.bun = self.root / "bun"
        self.bun.write_text(
            '#!/bin/sh\ntest "$*" = "run test:bun" && touch ../smoked\n'
        )
        self.bun.chmod(0o700)

    def test_local_build_publishes_verified_pair(self):
        self.setup_local()
        self.assets.return_value = {Path("desktop"): "digest", Path("cli"): "digest"}
        publish_local.publish(self.repo, self.bun)
        self.assertTrue((self.root / "smoked").exists())
        self.release.assert_called_once_with(
            self.private, "0.23.0", self.assets.return_value
        )
        self.assertFalse(runner.read("baseline.json"))

    def test_local_build_skips_other_checkouts_branches_and_dirty_trees(self):
        self.setup_local()
        publish_local.publish(self.root, self.bun)
        git(self.repo, "switch", "-q", "-c", "dev")
        publish_local.publish(self.repo, self.bun)
        git(self.repo, "switch", "-q", "main")
        self.line.write_text("work in progress")
        publish_local.publish(self.repo, self.bun)
        self.assets.assert_not_called()
        self.release.assert_not_called()

    def test_local_build_rejects_failed_smoke_and_changed_archives(self):
        self.setup_local()
        with self.assertRaises(subprocess.CalledProcessError):
            publish_local.publish(self.repo, "/usr/bin/false")
        self.assets.side_effect = [
            {Path("desktop"): "first"},
            {Path("desktop"): "second"},
        ]
        with self.assertRaisesRegex(RuntimeError, "Build changed"):
            publish_local.publish(self.repo, self.bun)
        self.release.assert_not_called()

    def test_local_build_requires_matching_private_main(self):
        self.setup_local()
        with patch.object(
            runner,
            "remote_main",
            side_effect=[self.upstream, self.private, self.upstream],
        ):
            with self.assertRaisesRegex(RuntimeError, "must match"):
                publish_local.publish(self.repo, self.bun)
            with self.assertRaisesRegex(RuntimeError, "advanced"):
                publish_local.publish(self.repo, self.bun)
        self.release.assert_not_called()

    def test_release_keeps_existing_assets(self):
        published = {
            "target_commitish": self.private,
            "prerelease": True,
            "draft": False,
            "assets": [{"name": "cli.tar.gz", "digest": "sha256:original"}],
            "html_url": "local",
        }
        with (
            patch.object(runner, "release_info", return_value=published),
            patch.object(
                runner, "run", return_value=self.private + " refs/tags/example"
            ) as run,
        ):
            self.assertEqual(
                runner.release(
                    self.private, "0.23.0", {Path("cli.tar.gz"): "sha256:rebuilt"}
                ),
                "local",
            )
            self.assertEqual([call.args[0] for call in run.call_args_list], ["git"])

    def test_public_repo_is_rejected(self):
        self.enterContext(
            patch.object(runner, "run", return_value='{"private": false}')
        )
        with self.assertRaisesRegex(RuntimeError, "private fork"):
            runner.check_private()

    def test_cleanup_after_failure(self):
        with (
            patch.object(
                runner,
                "now",
                return_value=dt.datetime(2026, 12, 30, 4, tzinfo=runner.ZONE),
            ),
            patch("sys.argv", ["runner", "daily"]),
            patch.object(runner, "sync", side_effect=RuntimeError("bad")) as sync,
            self.assertRaisesRegex(RuntimeError, "bad"),
        ):
            runner.main()
        self.assertFalse(sync.call_args.args[0].exists())
        self.assertFalse(runner.read("completed.json"))

    def test_outside_window_and_second_run_skip(self):
        for hour in [3, 4, 5, 6, 12]:
            with (
                patch.object(
                    runner,
                    "now",
                    return_value=dt.datetime(2026, 12, 30, hour, tzinfo=runner.ZONE),
                ),
                patch("sys.argv", ["runner", "daily"]),
                patch.object(runner, "sync") as sync,
            ):
                runner.main()
                self.assertEqual(sync.call_count, int(hour == 4))


class BuildAlertTests(unittest.TestCase):
    def test_telegram_html_card_and_clickable_release(self):
        url = "https://github.com/example/app/releases/tag/v1?x=1&y=2"
        with (patch.object(telegram_notify, "settings", return_value={"token": "123:test", "chat_id": 1}),
              patch.object(telegram_notify.socket, "gethostname", return_value="a&b"),
              patch.object(telegram_notify.time, "gmtime", return_value=telegram_notify.time.gmtime(0)),
              patch.object(telegram_notify.http.client, "HTTPSConnection") as https):
            conn = https.return_value
            conn.getresponse.return_value.status = 200
            conn.getresponse.return_value.read.return_value = b'{"ok":true}'
            result = telegram_notify.build_event(
                "Build succeeded", version="1.0", commit="0123456789abcdef", url=url
            )
            self.assertEqual(result, "sent")
            payload = json.loads(conn.request.call_args.args[2])
        self.assertEqual(payload["parse_mode"], "HTML")
        self.assertTrue(payload["link_preview_options"]["is_disabled"])
        self.assertEqual(payload["text"], (
            "<b>✅ Build succeeded · Paseo Bun</b>\n"
            "<pre>Targets   Linux, Windows\nVersion   v1.0\nCommit    0123456789ab\n"
            "Host      a&amp;b\nTime      1970-01-01 00:00 UTC</pre>\n"
            '<a href="https://github.com/example/app/releases/tag/v1?x=1&amp;y=2">View release</a>'
        ))

    def test_start_failure_and_conflict_escape_dynamic_values(self):
        start = telegram_notify.build_message("Building", source="dev<1&2")
        self.assertIn("🔨 Building · Paseo Bun", start)
        self.assertIn("Source    dev&lt;1&amp;2", start)
        failure = telegram_notify.build_message("Build failed", step="verify", error="TimeoutError")
        self.assertIn("❌ Build failed · Paseo Bun", failure)
        self.assertIn("Step      verify\nError     TimeoutError", failure)
        conflict = telegram_notify.message("fork", "branch", "a", "b", ["a</pre>&b\nfile"])
        self.assertIn("⚠️ Merge conflict · Paseo Bun", conflict)
        self.assertIn("a&lt;/pre&gt;&amp;b?file", conflict)
        self.assertEqual(conflict.count("</pre>"), 1)

    def test_transient_error_retries_until_acknowledged(self):
        with (patch.object(telegram_notify, "deliver", side_effect=["delivery failed", "sent"]) as deliver,
              patch.object(telegram_notify.time, "sleep") as sleep):
            self.assertEqual(telegram_notify.build_event("Build succeeded", version="1"), "sent")
        self.assertEqual(deliver.call_count, 2)
        self.assertEqual(deliver.call_args_list[0], deliver.call_args_list[1])
        sleep.assert_called_once_with(2)

    def test_failure_retries_are_bounded_and_bad_credentials_are_not_retried(self):
        for result, attempts in [("delivery failed", 3), ("credential missing or invalid", 1)]:
            with (patch.object(telegram_notify, "deliver", return_value=result) as deliver,
                  patch.object(telegram_notify.time, "sleep")):
                self.assertEqual(telegram_notify.build_event("Building", version="1"), result)
                self.assertEqual(deliver.call_count, attempts)


if __name__ == "__main__":
    unittest.main()
