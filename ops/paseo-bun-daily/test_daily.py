import datetime as dt
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import merge
import runner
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
        self.line.write_text("layout({ width: 390, height: 800 });\n")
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
        self.line.write_text("layout({ width: 390, height: 844 });\n")
        self.upstream = self.commit("upstream")
        git(self.repo, "switch", "-q", "main")
        self.line.write_text("layout({ width: 400, height: 800 });\n")
        self.private = self.commit("fork")

    def commit(self, message):
        git(self.repo, "add", ".")
        git(self.repo, "commit", "-qm", message)
        return git(self.repo, "rev-parse", "HEAD")

    def test_merge_keeps_both_edits_and_fixes_version(self):
        self.assertTrue(merge.integrate(self.repo, self.upstream, "0.23.0-tp"))
        self.assertEqual(
            self.line.read_text(), "layout({ width: 400, height: 844 });\n"
        )
        self.assertIn(
            'version = "0.23.0"', (self.repo / merge.TAURI / "Cargo.toml").read_text()
        )
        self.assertFalse(merge.integrate(self.repo, self.upstream, "0.23.0-tp"))
        self.assertEqual(git(self.repo, "status", "--porcelain"), "")

    def test_competing_edit_blocks(self):
        self.line.write_text("layout({ width: 400, height: 600 });\n")
        head = self.commit("competing")
        with self.assertRaisesRegex(RuntimeError, "Unresolved conflicts"):
            merge.integrate(self.repo, self.upstream, "0.23.0-tp")
        self.assertEqual(git(self.repo, "rev-parse", "HEAD"), head)

    def test_version_conflict(self):
        text = (
            '<<<<<<< HEAD\n"version": "0.22.4-bun.9",\n||||||| base\n'
            '"version": "0.22.4-bun.8",\n=======\n"version": "0.23.0",\n>>>>>>> incoming\n'
        )
        self.assertEqual(
            merge.resolve("package-lock.json", text), '"version": "0.23.0",\n'
        )
        self.assertEqual(merge.resolve("unrelated.json", text), text)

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
