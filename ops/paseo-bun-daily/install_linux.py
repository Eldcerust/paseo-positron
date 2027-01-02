"""Activate complete Linux bundles without replacing any running process."""

import hashlib
import json
import os
import platform
import re
import shutil
import subprocess
import tarfile
import tempfile
from pathlib import Path

OPT = Path.home() / ".local/opt"
VERSION = r"\d+\.\d+\.\d+(?:-bun\.\d+)?"
COMMIT = r"[0-9a-f]{40}"


def link_target(name):
    link = OPT / f"paseo-bun-{name}"
    if not link.is_symlink():
        raise ValueError(f"Expected a version link at {link}")
    target = link.resolve(strict=True)
    if target.parent != OPT.resolve() or not re.fullmatch(
        rf"paseo-bun-{VERSION}-[0-9a-f]{{9,40}}", target.name
    ):
        raise ValueError(f"Unexpected Paseo installation at {target}")
    return target


def probe(root, binary):
    # Never hand an unpacked candidate the real home, login or running daemon.
    return subprocess.check_output(
        [
            "bwrap", "--unshare-all", "--die-with-parent", "--new-session",
            "--ro-bind", "/usr", "/usr", "--ro-bind", "/etc", "/etc",
            "--symlink", "usr/lib", "/lib", "--symlink", "usr/lib", "/lib64",
            "--symlink", "usr/bin", "/bin", "--dev", "/dev", "--proc", "/proc",
            "--tmpfs", "/tmp", "--ro-bind", root, "/app", "--chdir", "/app",
            f"/app/{binary}", "--version",
        ],
        env={"PATH": "/usr/bin:/bin", "HOME": "/tmp", "LANG": "C.UTF-8"},
        text=True, timeout=20,
    ).strip()


def validate(root, commit, version):
    expected = dict(sourceCommit=commit, sourceDirty=False, version=version,
                    platform="linux", arch="x64", mode="native-aot", webUi=True, trim=True)
    for filename, binary in [("build-info.json", "paseo-bun"),
                             ("desktop-info.json", "paseo-bun-desktop")]:
        info = json.loads((root / filename).read_text())
        expected["archive"] = f"{binary}-{version}-linux-x64-aot.tar.gz"
        if binary == "paseo-bun-desktop":
            expected.update(shell="tauri-v2", uiHost="elysia")
        if not expected.items() <= info.items():
            raise ValueError(f"Wrong release metadata in {filename}")
        exe = root / binary
        if exe.is_symlink() or not exe.is_file() or not os.access(exe, os.X_OK):
            raise ValueError(f"Missing executable {binary}")
    if not (root / "packages/app/dist/index.html").is_file():
        raise ValueError("Missing packaged Web UI")
    if probe(root, "paseo-bun") != version.split("-")[0]:
        raise ValueError("CLI version mismatch")
    if probe(root, "paseo-bun-desktop") != f"Paseo Positron Desktop {version}":
        raise ValueError("Desktop version mismatch")


def switch(old, new):
    if old == new:
        return
    previous = OPT / "paseo-bun-previous"
    if previous.exists() and not previous.is_symlink():
        raise ValueError(f"Refusing to replace {previous}")
    with tempfile.TemporaryDirectory(dir=OPT) as tmp:
        staged = Path(tmp) / "link"
        if link_target("current") != old:
            raise RuntimeError("The active install changed during verification")
        staged.symlink_to(old)
        staged.replace(previous)
        staged.symlink_to(new)
        staged.replace(OPT / "paseo-bun-current")
    print(f"Selected {new.name} for future launches. Running processes are unchanged.")


def rollback():
    old, new = link_target("current"), link_target("previous")
    info = json.loads((new / "desktop-info.json").read_text())
    if (not re.fullmatch(COMMIT, info["sourceCommit"])
            or not re.fullmatch(VERSION, info["version"])
            or not f"paseo-bun-{info['version']}-{info['sourceCommit']}".startswith(new.name)):
        raise ValueError("Rollback target does not match its metadata")
    validate(new, info["sourceCommit"], info["version"])
    switch(old, new)


def prune():
    # Only bundles marked by this installer. Retain active executables, including
    # a daemon that may have run through several consecutive daily releases.
    keep = {link_target("current"), link_target("previous")}
    for exe in Path("/proc").glob("[0-9]*/exe"):
        try:
            keep.add(exe.readlink().parent)
        except OSError:
            continue
    for marker in OPT.glob("paseo-bun-*/.paseo-installed"):
        root = marker.parent
        if root.is_symlink() or root.resolve() in keep or not marker.is_file():
            continue
        if re.fullmatch(rf"paseo-bun-{VERSION}-{COMMIT}", root.name) and (
            not marker.is_symlink() and marker.read_text() == root.name
        ):
            shutil.rmtree(root)


def install(archive, checksum, commit, version, digests):
    if platform.system() != "Linux" or platform.machine() != "x86_64":
        raise RuntimeError("This installer is for Linux x86-64 only")
    if not re.fullmatch(COMMIT, commit) or not re.fullmatch(VERSION, version):
        raise ValueError("Invalid release identity")
    name = f"paseo-bun-desktop-{version}-linux-x64-aot.tar.gz"
    if archive.name != name or checksum.name != name + ".sha256":
        raise ValueError("Expected the Linux desktop bundle and its checksum")
    old = link_target("current")
    dest = old.parent / f"paseo-bun-{version}-{commit}"
    if checksum.is_symlink() or checksum.stat().st_size > 512 or archive.is_symlink():
        raise ValueError("Invalid release files")
    check = checksum.read_bytes()
    with archive.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
        if (digests.get(name) != "sha256:" + digest
                or digests.get(checksum.name) != "sha256:" + hashlib.sha256(check).hexdigest()
                or check.decode().split() != [digest, name]):
            raise ValueError("Release checksum mismatch")
        if dest.is_symlink():
            raise ValueError("Unexpected install directory link")
        if dest.exists():
            marker = dest / ".paseo-installed"
            if not marker.is_file() or marker.is_symlink() or marker.read_text() != dest.name:
                raise ValueError("Refusing to reuse an unmanaged installation")
            validate(dest, commit, version)
        else:
            stream.seek(0)
            with tempfile.TemporaryDirectory(prefix=".paseo-stage-", dir=OPT) as tmp:
                root = Path(tmp) / "paseo-bun"
                # Keep space for the user's work even if a package expands unexpectedly.
                budget = min(2 * 1024**3, shutil.disk_usage(OPT).free - 1024**3)
                with tarfile.open(fileobj=stream, mode="r:gz") as bundle:
                    for member in bundle:
                        budget -= member.size
                        if budget < 0:
                            raise ValueError("Bundle exceeds available installation space")
                        path = Path(member.name)
                        if (not path.is_relative_to("paseo-bun") or ".." in path.parts
                                or not (member.isfile() or member.isdir() or member.issym())):
                            raise ValueError("Unexpected bundle member")
                        if member.issym():
                            target = Path(tmp) / path.parent / member.linkname
                            if path == Path("paseo-bun") or not target.resolve().is_relative_to(root):
                                raise ValueError("Link outside the bundle")
                        bundle.extract(member, tmp, filter="data")
                validate(root, commit, version)
                (root / ".paseo-installed").write_text(dest.name)
                root.rename(dest)
    switch(old, dest)
    try:
        prune()
    except (OSError, ValueError) as error:
        print(f"Deferred cleanup of inactive bundles: {error}")
    return dest
