"""Publish a finished desktop build from the registered local checkout only."""

import fcntl
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import runner
from merge import git

CHECKOUT = Path(__file__).with_name("checkout")


def publish(source, bun):
    if source != Path(CHECKOUT.read_text().strip()):
        return
    if git(source, "remote", "get-url", "origin") != runner.ORIGIN:
        raise RuntimeError("Unexpected private build origin")
    if git(source, "branch", "--show-current") != "main" or git(
        source, "status", "--porcelain"
    ):
        print("Local build only. Automatic release requires a clean main checkout.")
        return

    commit = git(source, "rev-parse", "HEAD")
    version = json.loads(git(source, "show", "HEAD:packages/desktop-bun/package.json"))[
        "version"
    ]
    runner.check_private()
    if runner.remote_main() != commit:
        raise RuntimeError(
            "Build retained locally. The commit must match private main."
        )

    # The desktop command already checked the launcher. Exercise the packaged CLI,
    # daemon and plugins before allowing the pair of archives to leave this host.
    assets = runner.artifacts(source, commit, version)
    subprocess.run([bun, "run", "test:bun"], cwd=source, check=True)
    if git(source, "rev-parse", "HEAD") != commit or git(
        source, "status", "--porcelain"
    ):
        raise RuntimeError("Checkout changed during verification")
    if runner.artifacts(source, commit, version) != assets:
        raise RuntimeError("Build changed during verification")
    with tempfile.TemporaryDirectory(prefix="paseo-windows-", dir="/tmp") as work:
        windows = runner.windows_assets(Path(work), source, commit, version, assets)
        runner.check_private()
        if runner.remote_main() != commit:
            raise RuntimeError("Private main advanced during verification")
        if runner.artifacts(source, commit, version) != assets:
            raise RuntimeError("Linux archives changed during Windows build")
        url = runner.release(commit, version, assets | windows)
        if (runner.STATE / "auto-install").is_file():
            runner.report("Installing Linux desktop and CLI", commit=commit, url=url)
            runner.install_published(commit, version, assets)
        runner.report("Published", commit=commit, url=url)
        print(f"Private Linux and Windows release for {commit[:12]}: {url}", flush=True)


if __name__ == "__main__":
    os.umask(0o077)
    with (runner.STATE / "lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SystemExit(
                "Another Paseo Bun release is active. Local archives retained."
            ) from None
        publish(Path.cwd(), sys.argv[1])
