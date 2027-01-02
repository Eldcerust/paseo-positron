"""Build the Windows x64 pair inside the isolated build sandbox."""

import base64
import hashlib
import json
import os
import re
import select
import shutil
import subprocess
import sys
import tarfile
import urllib.request
from pathlib import Path

TARGET = "x86_64-pc-windows-gnu"
TAURI = Path("packages/desktop-bun/src-tauri")
FLAGS = ["--locked", "--target", TARGET, "--manifest-path", TAURI / "Cargo.toml"]
DRIVE = Path("/tmp/wine/drive_c")
STAGE = DRIVE / "paseo-bun"
DIST = Path("dist")
NATIVE = {
    "pty": "node_modules/node-pty",
    "speech": "node_modules/sherpa-onnx-win-x64",
    "esbuild": "packages/server/node_modules/@esbuild/win32-x64",
}


def run(*args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)


def prepare():
    run("cargo", "fetch", *FLAGS)
    packages = json.loads(Path("package-lock.json").read_text())["packages"]
    for name, key in NATIVE.items():
        spec = packages[key]
        if not spec["resolved"].startswith("https://registry.npmjs.org/"):
            raise ValueError(f"Unexpected registry for {name}")
        algorithm, checksum = spec["integrity"].split("-", 1)
        if algorithm != "sha512":
            raise ValueError(f"Unsupported integrity for {name}")
        archive = Path(f"/tmp/{name}.tgz")
        run(
            "curl",
            "-fsS",
            "--max-time",
            "180",
            "--retry",
            "3",
            "-o",
            archive,
            spec["resolved"],
        )
        with archive.open("rb") as stream:
            if hashlib.file_digest(stream, "sha512").digest() != base64.b64decode(
                checksum
            ):
                raise ValueError(f"Bad checksum for {name}")
        with tarfile.open(archive) as tar:
            tar.extractall(Path("/tmp") / name, filter="data")


def stage():
    # Use the same traced JS graph and compressed web UI as the tested Linux CLI.
    # Replace all native packages before materializing the workspace aliases.
    with tarfile.open("linux.tar.gz") as tar:
        tar.extractall(DRIVE, filter="data")
    (STAGE / "paseo-bun").unlink()
    modules = STAGE / "node_modules"
    shutil.rmtree(modules / "sherpa-onnx-linux-x64")
    shutil.rmtree(STAGE / "packages/server/node_modules/@esbuild/linux-x64")
    for name in ("speech", "esbuild"):
        shutil.copytree(Path("/tmp") / name / "package", STAGE / NATIVE[name])
    pty = modules / "node-pty"
    shutil.rmtree(pty)
    for item in ("lib", "prebuilds/win32-x64"):
        shutil.copytree(Path("/tmp/pty/package") / item, pty / item)
    for item in ("package.json", "LICENSE"):
        shutil.copy2(Path("/tmp/pty/package") / item, pty / item)
    # Keep native module resolution relative to the installed node-pty directory.
    # Bun's disk worker dispatch also requires a filename with a JS extension.
    agent = pty / "lib/windowsPtyAgent.js"
    replace(agent, "'conpty_console_list_agent'", "'conpty_console_list_agent.js'")
    for relative in (
        "packages/server/dist/server/terminal/terminal.js",
        "packages/server/dist/server/terminal-worker/terminal-worker.mjs",
    ):
        replace(
            STAGE / relative,
            'import * as pty from "node-pty";',
            'import {createRequire as ptyRequire} from "node:module";\n'
            f'const pty = ptyRequire(globalThis.paseoModuleUrl?.("{relative}") ?? import.meta.url)("node-pty");',
        )
    for alias in (modules / "@getpaseo").iterdir():
        if alias.is_symlink():
            target = alias.resolve(strict=True)
            if not target.is_relative_to(STAGE / "packages"):
                raise ValueError("Invalid workspace link")
            alias.unlink()
            shutil.copytree(target, alias)
    for path in STAGE.rglob("*"):
        if path.is_symlink() or path.suffix == ".so" or path.name == "linux-x64":
            raise ValueError(f"Unexpected Windows runtime file {path}")
    for path in (
        "node_modules/node-pty/prebuilds/win32-x64/conpty.node",
        "node_modules/node-pty/prebuilds/win32-x64/conpty_console_list.node",
        "node_modules/node-pty/prebuilds/win32-x64/conpty/conpty.dll",
        "node_modules/node-pty/lib/worker/conoutSocketWorker.js",
        "node_modules/sherpa-onnx-win-x64/sherpa-onnx.node",
        "packages/server/node_modules/@esbuild/win32-x64/esbuild.exe",
    ):
        if not (STAGE / path).is_file():
            raise ValueError(f"Missing Windows dependency {path}")


def replace(path, original, replacement):
    text = path.read_text()
    if text.count(original) != 1:
        raise ValueError(f"Unexpected dependency layout in {path}")
    path.write_text(text.replace(original, replacement))


def relocate(bundle):
    # Bun folds CommonJS paths into the prebundle. Restore runtime-relative
    # filenames so unpacking on a different machine cannot break asset lookup.
    prefix = str(STAGE) + "/"
    pattern = r'(__dirname|__filename)="' + re.escape(prefix) + r'([^"]+)"'

    def runtime_path(match):
        return (
            match[1] + "=paseoWindowsPath.join("
            "paseoWindowsPath.dirname(process.execPath)," + json.dumps(match[2]) + ")"
        )

    result = re.sub(pattern, runtime_path, bundle)
    if prefix in result:
        raise ValueError("Windows bundle retains a temporary host path")
    return 'import paseoWindowsPath from "node:path";\n' + result


def compile_engine():
    # Wine fails to resolve the multi-directory graph in Bun's AOT compiler.
    # Prebundle it for Windows, then run Windows Bun's native AOT compiler.
    shutil.copy2("/tmp/bun_win/package/bin/bun.exe", DRIVE / "bun.exe")
    info = json.loads((STAGE / "build-info.json").read_text())
    revision = run(
        "wine", "bun.exe", "--revision", cwd=DRIVE, capture_output=True, text=True
    )
    if revision.stdout.strip() != info["bunRevision"]:
        raise ValueError("Bun compiler revisions differ")
    run(
        "bun",
        "build",
        "aot-entry.js",
        "--target",
        "bun",
        "--production",
        "--define",
        'process.platform="win32"',
        "--outfile",
        "../bundle.js",
        cwd=STAGE,
    )
    bundle = DRIVE / "bundle.js"
    bundle.write_text(relocate(bundle.read_text()))
    log = Path("/tmp/windows-aot.log")
    with log.open("w") as out:
        try:
            run(
                "wine",
                "bun.exe",
                "compile",
                "bundle.js",
                "--production",
                "--trim",
                "--aot-allow-code-from-disk",
                "--outfile",
                "paseo-bun/paseo-bun.exe",
                cwd=DRIVE,
                stdout=out,
                stderr=subprocess.STDOUT,
                timeout=900,
            )
        except subprocess.CalledProcessError:
            print(log.read_text(errors="replace")[-2048:], flush=True)
            raise
    info.update(
        platform="win32",
        aotInput="windows-prebundled-javascript",
        archive=f"paseo-bun-{info['version']}-win32-x64-aot.tar.gz",
    )
    (STAGE / "build-info.json").write_text(json.dumps(info, indent=2) + "\n")
    return info


def archive(name):
    file = DIST / name
    run("tar", "-czf", file.resolve(), "-C", DRIVE, STAGE.name)
    with file.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    (DIST / (name + ".sha256")).write_text(f"{digest}  {name}\n")


def verify(info):
    for exe, version in [
        ("paseo-bun-desktop.exe", "Paseo Positron Desktop " + info["version"]),
        ("paseo-bun.exe", info["upstreamVersion"]),
    ]:
        actual = run(
            "wine",
            exe,
            "--version",
            cwd=STAGE,
            capture_output=True,
            text=True,
            timeout=45,
        )
        if actual.stdout.strip() != version:
            raise ValueError(f"Invalid version from {exe}")
    with subprocess.Popen(
        [
            "wine",
            "paseo-bun.exe",
            "ui-host",
            "--port",
            "0",
            "--daemon-url",
            "http://127.0.0.1:1",
        ],
        cwd=STAGE,
        stdout=subprocess.PIPE,
        text=True,
    ) as process:
        try:
            if not select.select([process.stdout], [], [], 45)[0]:
                raise RuntimeError("Windows UI startup timed out")
            ready = json.loads(process.stdout.readline())
            url = ready["url"]
            if ready["type"] != "paseo-ui-ready" or not url.startswith(
                "http://127.0.0.1:"
            ):
                raise ValueError("Unexpected Windows UI host")
            with urllib.request.urlopen(
                url + "/__paseo_ui/health", timeout=10
            ) as response:
                if json.load(response)["framework"] != "elysia":
                    raise ValueError("Expected Elysia")
            with urllib.request.urlopen(url + "/", timeout=10) as response:
                if b"<html" not in response.read().lower():
                    raise ValueError("Missing Windows UI")
        finally:
            process.kill()
    print("Windows desktop, CLI, Elysia and web assets passed under Wine", flush=True)


def verify_daemon():
    # Each build has its own Wine prefix and loopback-only network namespace.
    address = "127.0.0.1:18818"
    home = DRIVE / "smoke-home"
    home.mkdir()
    settings = {
        "version": 1,
        "pluginsEnabled": True,
        "daemon": {
            "listen": address,
            "relay": {"enabled": False},
            "mcp": {"enabled": False},
        },
        "features": {
            "webUi": {"enabled": True},
            "dictation": {"enabled": False},
            "voiceMode": {"enabled": False},
        },
    }
    (home / "config.json").write_text(json.dumps(settings))
    plugin = DRIVE / "smoke-plugin"
    plugin.mkdir()
    plugin_id = "bun-aot-smoke"
    (plugin / "paseo-plugin.json").write_text(
        json.dumps({"id": plugin_id, "requirements": {"paseo": ">=0.8.0"}})
    )
    (plugin / "index.server.ts").write_text(
        "export default function activate() { return () => {} }\n"
    )
    profile = r"C:\smoke-home"

    def cli(*args):
        result = run(
            "wine",
            "paseo-bun.exe",
            *args,
            cwd=STAGE,
            env={**os.environ, "PASEO_HOME": profile},
            stdout=subprocess.PIPE,
            text=True,
            timeout=60,
        )
        return result.stdout

    cli("daemon", "start", "--home", profile, "--timeout", "30")
    try:
        if json.loads(cli("--host", address, "ls", "--json")) != []:
            raise RuntimeError("Unexpected sessions in clean Windows profile")
        installed = json.loads(
            cli("--host", address, "plugin", "install", r"C:\smoke-plugin", "--json")
        )
        if installed.get("id") != plugin_id or installed.get("status") != "running":
            raise RuntimeError("Windows smoke plugin did not run")
        cli("--host", address, "plugin", "remove", plugin_id, "--json")
    finally:
        cli("daemon", "stop", "--home", profile, "--force", "--timeout", "10")
    print("Windows daemon and plugin smoke tests passed under Wine", flush=True)


def build():
    os.environ.update(
        XDG_RUNTIME_DIR="/tmp/runtime",
        WINEPREFIX="/tmp/wine",
        WINEDEBUG="-all",
        WINEDLLOVERRIDES="mscoree,mshtml,winemenubuilder.exe=d",
        PASEO_LAN_DISCOVERY="0",
    )
    run("cargo", "build", "--offline", "--release", *FLAGS)
    Path("/tmp/runtime").mkdir(mode=0o700, exist_ok=True)
    run("wineboot", "-u", timeout=120)
    run("wineserver", "-w", timeout=60)
    try:
        stage()
        info = compile_engine()
        DIST.mkdir(exist_ok=True)
        archive(info["archive"])
        for name in ("paseo-bun-desktop.exe", "WebView2Loader.dll"):
            shutil.copy2(TAURI / "target" / TARGET / "release" / name, STAGE / name)
        shutil.copy2("docs/bun-desktop.md", STAGE / "README-desktop.md")
        desktop = dict(
            info,
            shell="tauri-v2",
            uiHost="elysia",
            desktopTarget=TARGET,
            archive=f"paseo-bun-desktop-{info['version']}-win32-x64-aot.tar.gz",
        )
        (STAGE / "desktop-info.json").write_text(json.dumps(desktop, indent=2) + "\n")
        verify(info)
        verify_daemon()
        archive(desktop["archive"])
        (DIST / "paseo-bun").mkdir()
        for name in ("build-info.json", "desktop-info.json"):
            shutil.copy2(STAGE / name, DIST / "paseo-bun" / name)
    finally:
        subprocess.run(["wineserver", "-k"], check=False, timeout=15)


if __name__ == "__main__":
    {"windows-prepare": prepare, "windows-build": build}[sys.argv[1]]()
