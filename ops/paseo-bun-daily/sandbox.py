"""Run the Linux build without the user's home, GitHub login or live Paseo profile."""

import base64
import hashlib
import json
import os
import shutil
import subprocess
import tarfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
HOME = Path.home()
CACHE = HOME / ".cache/paseo-bun-daily"
RUST = HOME / ".rustup/toolchains/stable-x86_64-unknown-linux-gnu"


def provision(work, *, windows=False):
    CACHE.mkdir(parents=True, exist_ok=True, mode=0o700)
    # Pin and verify the bootstrap tools independently of the candidate checkout.
    for name, spec in json.loads((HERE / "tools.json").read_text()).items():
        if windows and name not in ("bun", "bun_win"):
            continue
        if not windows and name == "bun_win":
            continue
        expected = base64.b64decode(spec["integrity"].removeprefix("sha512-"))
        archive = CACHE / (spec["url"].split("/")[-1])

        def valid(path, checksum=expected):
            with path.open("rb") as f:
                return hashlib.file_digest(f, "sha512").digest() == checksum

        if not archive.exists() or not valid(archive):
            part = archive.with_suffix(".part")
            subprocess.run(
                [
                    "curl",
                    "-fsSL",
                    "--max-time",
                    "300",
                    "--retry",
                    "3",
                    "-o",
                    part,
                    spec["url"],
                ],
                check=True,
            )
            if not valid(part):
                part.unlink()
                raise RuntimeError(f"Unexpected {name} archive checksum")
            part.replace(archive)
        with tarfile.open(archive) as tar:
            tar.extractall(work / name, filter="data")
    (work / "bin").mkdir()
    for name, target in {
        "bun": "bun/package/bin/bun",
        "node": "node/package/bin/node",
        "npm": "npm/package/bin/npm-cli.js",
        "npx": "npm/package/bin/npx-cli.js",
    }.items():
        if not windows or name == "bun":
            (work / "bin" / name).symlink_to("../" + target)
    if windows:
        (work / "home").mkdir()
        for name in ["cargo", "npm"]:
            (CACHE / name).mkdir(exist_ok=True)
        return
    # The browser test directly reads the local Pill Hub strip. Expose only that fixture.
    fixture = Path("paseo-plugins/pill-hub/client/tool-strip.tsx")
    dest = work / "home" / fixture
    dest.parent.mkdir(parents=True)
    shutil.copyfile(HOME / fixture, dest)
    shutil.copyfile(HOME / fixture.with_name("strip.ts"), dest.with_name("strip.ts"))
    # Use independent caches. On Btrfs the initial copy shares file data, never inodes.
    for source, path in [
        (HOME / ".npm/_cacache", CACHE / "npm/_cacache"),
        (HOME / ".cargo/registry/cache", CACHE / "cargo/registry/cache"),
        (HOME / ".cargo/registry/index", CACHE / "cargo/registry/index"),
    ]:
        if source.is_dir() and not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(["cp", "-a", "--reflink=always", source, path], check=False)
    for name in ["cargo", "npm"]:
        (CACHE / name).mkdir(exist_ok=True)


def execute(work, phase):
    if phase not in ("prepare", "build", "verify", "windows-prepare", "windows-build"):
        raise ValueError(phase)
    args = [
        "bwrap",
        "--die-with-parent",
        "--new-session",
        "--unshare-all",
        "--ro-bind",
        "/usr",
        "/usr",
        "--ro-bind",
        "/etc",
        "/etc",
        "--symlink",
        "usr/bin",
        "/bin",
        "--symlink",
        "usr/lib",
        "/lib",
        "--symlink",
        "usr/lib",
        "/lib64",
        "--dev",
        "/dev",
        "--proc",
        "/proc",
        "--tmpfs",
        "/dev/shm",
        "--dir",
        "/run",
        "--dir",
        "/var",
        "--bind",
        work,
        "/tmp",
        "--ro-bind",
        HERE,
        "/runner",
        "--ro-bind",
        RUST,
        "/rust",
        "--bind",
        CACHE / "cargo",
        "/cargo",
        "--bind",
        CACHE / "npm",
        "/npm",
        "--chdir",
        "/tmp/src",
    ]
    if phase in ("prepare", "windows-prepare"):
        args += ["--share-net"]
    env = {
        "HOME": "/tmp/home",
        "PATH": "/tmp/bin:/rust/bin:/usr/bin:/bin",
        "LANG": "C.UTF-8",
        "USER": os.environ.get("USER", "builder"),
        "CI": "1",
        "npm_config_cache": "/npm",
        "EXPO_NO_TELEMETRY": "1",
        "CARGO_HOME": "/cargo",
        "CARGO_BUILD_JOBS": "2",
        "GOMAXPROCS": "3",
        "GOMEMLIMIT": "3GiB",
        "RAYON_NUM_THREADS": "3",
        "GIT_TERMINAL_PROMPT": "0",
        "TZ": "Asia/Jakarta",
    }
    subprocess.run([*args, "/bin/bash", "/runner/build.sh", phase], check=True, env=env)
