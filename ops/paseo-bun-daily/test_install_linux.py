import hashlib
import json
import tarfile
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import install_linux as installer
import runner


class LinuxInstallTest(unittest.TestCase):
    def setUp(self):
        self.tmp = self.enterContext(tempfile.TemporaryDirectory())
        self.opt = Path(self.tmp) / "opt"
        self.opt.mkdir()
        self.enterContext(patch.object(installer, "OPT", self.opt))
        self.probe = self.enterContext(patch.object(
            installer, "probe", side_effect=lambda _, binary:
            "0.23.0" if binary == "paseo-bun" else "Paseo Positron Desktop 0.23.0"
        ))
        self.old = self.opt / ("paseo-bun-0.23.0-" + "a" * 9)
        self.bundle(self.old, "a" * 40)
        (self.opt / "paseo-bun-current").symlink_to(self.old)
        self.commit = "b" * 40
        self.root = Path(self.tmp) / "candidate"
        self.bundle(self.root, self.commit)
        self.archive = Path(self.tmp) / "paseo-bun-desktop-0.23.0-linux-x64-aot.tar.gz"
        self.check = self.archive.with_name(self.archive.name + ".sha256")

    def bundle(self, root, commit):
        ui = root / "packages/app/dist"
        ui.mkdir(parents=True)
        (ui / "index.html").touch()
        (root / "node_modules").mkdir()
        (root / "node_modules/app").symlink_to("../packages/app")
        for binary, filename in [("paseo-bun", "build-info"), ("paseo-bun-desktop", "desktop-info")]:
            exe = root / binary
            exe.touch(mode=0o700)
            info = dict(sourceCommit=commit, sourceDirty=False, version="0.23.0",
                        platform="linux", arch="x64", mode="native-aot", webUi=True,
                        trim=True, shell="tauri-v2", uiHost="elysia",
                        archive=binary + "-0.23.0-linux-x64-aot.tar.gz")
            (root / (filename + ".json")).write_text(json.dumps(info))

    def pack(self):
        with tarfile.open(self.archive, "w:gz") as bundle:
            bundle.add(self.root, arcname="paseo-bun")
        digest = hashlib.sha256(self.archive.read_bytes()).hexdigest()
        self.check.write_text(f"{digest}  {self.archive.name}\n")
        return {p.name: runner.digest(p) for p in (self.archive, self.check)}

    def install(self):
        return installer.install(self.archive, self.check, self.commit, "0.23.0", self.pack())

    def assert_unchanged(self):
        self.assertEqual(installer.link_target("current"), self.old)
        self.assertEqual(set(self.opt.iterdir()), {self.old, self.opt / "paseo-bun-current"})

    def test_same_version_new_commit_repeat_and_rollback(self):
        new = self.install()
        self.assertEqual(self.install(), new)
        self.assertTrue((new / "node_modules/app").is_symlink())
        self.assertEqual(installer.link_target("current"), new)
        self.assertEqual(installer.link_target("previous"), self.old)
        installer.rollback()
        self.assertEqual(installer.link_target("current"), self.old)
        self.assertEqual(installer.link_target("previous"), new)

    def test_bad_digest_and_link_escape_never_activate(self):
        digests = self.pack()
        self.check.write_text("wrong")
        with self.assertRaisesRegex(ValueError, "checksum"):
            installer.install(self.archive, self.check, self.commit, "0.23.0", digests)
        (self.root / "link").symlink_to("../outside")
        with self.assertRaisesRegex(ValueError, "outside"):
            self.install()
        self.assert_unchanged()
        self.probe.assert_not_called()

    def test_bad_probe_or_commit_keeps_old_install(self):
        self.probe.side_effect = None
        self.probe.return_value = "wrong version"
        with self.assertRaisesRegex(ValueError, "version mismatch"):
            self.install()
        self.commit = "c" * 40
        with self.assertRaisesRegex(ValueError, "metadata"):
            self.install()
        self.assert_unchanged()

    def test_only_remove_marked_inactive_bundles(self):
        first = self.install()
        for key in ("c", "d"):
            self.commit = key * 40
            self.root = Path(self.tmp) / key
            self.bundle(self.root, self.commit)
            self.install()
        self.assertFalse(first.exists())
        self.assertTrue(self.old.exists())
        self.assertTrue(installer.link_target("previous").name.endswith("c" * 40))
        self.assertTrue(installer.link_target("current").name.endswith("d" * 40))

    def test_retry_fetches_only_the_published_desktop_and_checksum(self):
        digests = self.pack()
        release = dict(target_commitish=self.commit, draft=False, prerelease=True,
                       assets=[dict(name=k, digest=v) for k, v in digests.items()])

        def download(*args):
            path = args[-1]
            path.write_bytes((Path(self.tmp) / path.name).read_bytes())

        with patch.object(runner, "release_info", return_value=release), patch.object(
            runner, "run", side_effect=download
        ) as fetch:
            target = runner.install_published(self.commit, "0.23.0")
            self.assertEqual(installer.link_target("current"), target)
            self.assertEqual(fetch.call_count, 2)
            release["draft"] = True
            with self.assertRaisesRegex(RuntimeError, "published"):
                runner.install_published(self.commit, "0.23.0")
            self.assertEqual(fetch.call_count, 2)
