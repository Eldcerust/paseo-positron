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
from merge import git


class DailyTest(unittest.TestCase):
    def setUp(self):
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

    def test_failed_check_blocks_push(self):
        self.setup_remote()
        self.execute.side_effect = [None, None, RuntimeError("failed test")]
        with self.assertRaisesRegex(RuntimeError, "failed test"):
            self.attempt()
        self.assertEqual(runner.remote_main(), self.private)
        self.release.assert_not_called()

    def test_concurrent_push_blocks_release(self):
        self.setup_remote()
        self.assets.side_effect = lambda *_: git(
            self.remote, "update-ref", "refs/heads/main", self.upstream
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


if __name__ == "__main__":
    unittest.main()
