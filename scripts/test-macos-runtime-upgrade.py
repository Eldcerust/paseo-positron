"""Exercise the terminal worker across a live macOS runtime replacement.

Pass the previous and current .app paths. Only temporary copies are changed.
"""
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time


def test_upgrade(previous, current, root, warm):
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        address = "127.0.0.1:%d" % listener.getsockname()[1]
    home = root / "home"
    home.mkdir()
    (home / "config.json").write_text(json.dumps({
        "version": 1,
        "daemon": {"listen": address, "relay": {"enabled": False}, "mcp": {"enabled": False}},
    }))
    env = dict(HOME=str(root), PASEO_HOME=str(home), PATH="/usr/bin:/bin",
               SHELL="/bin/bash", PASEO_LAN_DISCOVERY="0")
    runtime = root / "runtime"
    staged = root / "replacement"
    for app, dst in [(previous, runtime), (current, staged)]:
        subprocess.run(["ditto", app / "Contents/Resources/runtime", dst], check=True)
    alias = staged / "paseo-bun"
    assert alias.readlink() == Path("paseo-positron-cli")
    binary = runtime / "paseo-bun"

    def cli(*args, fail=False):
        result = subprocess.run([binary, *args], cwd=root, env=env, capture_output=True,
                                text=True, timeout=50)
        if fail:
            assert result.returncode and "ENOENT" in result.stderr + result.stdout, result
            print("Reproduced missing runtime ENOENT")
        else:
            assert result.returncode == 0, result
        return result.stdout

    def terminal(*args, **kwargs):
        return cli("--host", address, "terminal", *args, **kwargs)

    def create():
        return json.loads(terminal("create", "--cwd", str(root), "--json"))["id"]

    def verify(session):
        terminal("send-keys", session, "printf 'pty-%s-ok\\n' " + session, "Enter")
        for _ in range(12):
            if f"pty-{session}-ok" in terminal("capture", session):
                terminal("kill", session)
                return
            time.sleep(.2)
        raise AssertionError("Missing PTY output")

    for upgrade in [True, False]:
        cli("daemon", "start", "--home", home, "--timeout", "30")
        try:
            if upgrade:
                # Creating a terminal before the swap would reuse a warm worker.
                existing = create() if warm else None
                runtime.rename(root / "original")
                staged.rename(runtime)
                binary = runtime / "paseo-positron-cli"
                if existing:
                    verify(existing)
                    print("Pre-upgrade shell survived replacement")
                else:
                    legacy = runtime / "paseo-bun"
                    legacy.rename(root / "legacy-link")
                    terminal("create", "--cwd", str(root), "--json", fail=True)
                    (root / "legacy-link").rename(legacy)
                    verify(create())
                    print("Cold worker retry passed")
            verify(create())
            print("New terminal input, capture and shutdown passed")
        finally:
            cli("daemon", "stop", "--home", home, "--timeout", "15")


if __name__ == "__main__":
    for warm in (False, True):
        with tempfile.TemporaryDirectory() as folder:
            test_upgrade(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve(), Path(folder), warm)
