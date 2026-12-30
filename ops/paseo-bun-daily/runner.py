"""Trusted host-side runner. Only the isolated build sees the candidate source."""

import argparse
import datetime as dt
import fcntl
import hashlib
import json
import os
import re
import shutil
import signal
import subprocess
import tarfile
import tempfile
from pathlib import Path
from zoneinfo import ZoneInfo

import install_linux
import sandbox
import telegram_notify
from merge import MergeConflict, git, integrate, tip

FORK = "Eldcerust/paseo-positron"
ORIGIN = f"https://github.com/{FORK}.git"
UPSTREAM = "https://github.com/maci0/paseo.git"
ZONE = ZoneInfo("Asia/Jakarta")
STATE = Path.home() / ".local/state/paseo-bun-daily"
PREFIX = f"paseo-bun-daily-{os.getuid()}-"


def now():
    return dt.datetime.now(ZONE)


def record(name, **data):
    file = STATE / name
    tmp = file.with_suffix(".tmp")
    tmp.write_text(json.dumps(dict(time=now().isoformat(), **data), indent=2) + "\n")
    tmp.replace(file)


def read(name):
    path = STATE / name
    return json.loads(path.read_text()) if path.exists() else {}


def report(stage, **data):
    print(now().isoformat(timespec="seconds"), stage, data, flush=True)
    record("status.json", stage=stage, **data)


def run(*args):
    return subprocess.run(
        args, check=True, text=True, stdout=subprocess.PIPE
    ).stdout.strip()


def remote_main():
    result = run("git", "ls-remote", "--exit-code", ORIGIN, "refs/heads/main")
    return result.split()[0]


def check_private():
    info = json.loads(run("gh", "api", f"repos/{FORK}"))
    if not (
        info["private"] and info["full_name"] == FORK and info["permissions"]["push"]
    ):
        raise RuntimeError("Expected the writable private fork")


def checkout(root, seed, head, upstream, branch):
    repo = root / "merge"
    if (seed / ".git").is_dir():
        # Borrow objects only. Never check out, commit or reset anything in the user's workspace.
        run("git", "clone", "-q", "--shared", "--no-checkout", "--no-tags", seed, repo)
        git(repo, "remote", "set-url", "origin", ORIGIN)
    else:
        run(
            "git",
            "clone",
            "-q",
            "--no-checkout",
            "--no-tags",
            "--single-branch",
            ORIGIN,
            repo,
        )
    git(repo, "config", "user.name", "Paseo Bun Daily")
    git(repo, "config", "user.email", "15983502+Eldcerust@users.noreply.github.com")
    for remote, ref, oid in [(ORIGIN, "main", head), (UPSTREAM, branch, upstream)]:
        if subprocess.run(
            ["git", "-C", repo, "cat-file", "-e", oid + "^{commit}"],
            stderr=subprocess.DEVNULL,
            check=False,
        ).returncode:
            git(
                repo,
                "fetch",
                "--no-tags",
                "--no-recurse-submodules",
                remote,
                "refs/heads/" + ref,
            )
            if git(repo, "rev-parse", "FETCH_HEAD") != oid:
                raise RuntimeError(f"{ref} changed during fetch")
    git(repo, "checkout", "--quiet", "--detach", head)
    return repo


def digest(file):
    if file.is_symlink() or not file.is_file():
        raise ValueError(f"Missing regular artifact {file.name}")
    with file.open("rb") as stream:
        return "sha256:" + hashlib.file_digest(stream, "sha256").hexdigest()


def artifacts(source, commit, version, platform="linux"):
    if platform not in ("linux", "win32"):
        raise ValueError("Unsupported release platform")
    if not re.fullmatch(r"\d+\.\d+\.\d+(?:-bun\.\d+)?", version):
        raise ValueError("Invalid desktop version")
    dist = source / "dist"
    if any(path.is_symlink() for path in (source, dist, dist / "paseo-bun")):
        raise ValueError("Unexpected output location")
    assets = {}
    for mode, prefix in [("build", "paseo-bun"), ("desktop", "paseo-bun-desktop")]:
        file = dist / "paseo-bun" / f"{mode}-info.json"
        if file.is_symlink() or not file.is_file() or file.stat().st_size > 16384:
            raise ValueError("Invalid build metadata")
        info = json.loads(file.read_text())
        archive = dist / f"{prefix}-{version}-{platform}-x64-aot.tar.gz"
        expected = {
            "sourceCommit": commit,
            "sourceDirty": False,
            "version": version,
            "archive": archive.name,
            "platform": platform,
            "arch": "x64",
            "mode": "native-aot",
            "webUi": True,
            "trim": True,
        }
        if mode == "desktop":
            expected.update(shell="tauri-v2", uiHost="elysia")
        if platform == "win32":
            expected["aotInput"] = "windows-prebundled-javascript"
            if mode == "desktop":
                expected["desktopTarget"] = "x86_64-pc-windows-gnu"
        if not expected.items() <= info.items():
            raise ValueError(f"Unexpected provenance or runtime in {file.name}")
        check = Path(str(archive) + ".sha256")
        assets[archive] = digest(archive)
        assets[check] = digest(check)
        if check.stat().st_size > 512 or check.read_text().split() != [
            assets[archive].split(":")[1],
            archive.name,
        ]:
            raise ValueError(f"Checksum mismatch for {archive.name}")
    return assets


def windows_assets(work, source, commit, version, linux):
    """Use the verified CLI trace and the same Git tree for the Windows pair."""
    if shutil.disk_usage(work).free < 4 * 1024**3:
        raise RuntimeError("Less than 4 GiB available for the Windows build")
    cli = next(
        path
        for path in linux
        if path.name == f"paseo-bun-{version}-linux-x64-aot.tar.gz"
    )
    tree = work / "src"
    tree.mkdir()
    # Export only tracked inputs, never a developer's home or installed dependencies.
    with tempfile.TemporaryFile(dir=work) as snapshot:
        subprocess.run(
            [
                "git",
                "-C",
                source,
                "archive",
                commit,
                "packages/desktop-bun/src-tauri",
                "packages/desktop/assets/icon.ico",
                "docs/bun-desktop.md",
                "package-lock.json",
            ],
            stdout=snapshot,
            check=True,
        )
        snapshot.seek(0)
        with tarfile.open(fileobj=snapshot) as archive:
            archive.extractall(tree, filter="data")
    copied = tree / "linux.tar.gz"
    shutil.copyfile(cli, copied)
    if digest(copied) != linux[cli]:
        raise ValueError("Linux input changed before Windows packaging")
    sandbox.provision(work, windows=True)
    for phase in ("windows-prepare", "windows-build"):
        report(phase, commit=commit)
        sandbox.execute(work, phase)
    return artifacts(tree, commit, version, "win32")


def release_info(tag):
    releases = json.loads(run("gh", "api", f"repos/{FORK}/releases?per_page=100"))
    return next((r for r in releases if r["tag_name"] == tag), None)


def release(commit, version, assets):
    tag = f"bun-daily-v{version}-{commit[:12]}"
    info = release_info(tag)
    uploading = not info or info["draft"]
    if info and (info["target_commitish"] != commit or not info["prerelease"]):
        raise RuntimeError("Existing release has a different target or channel")
    if not info:
        run(
            "gh",
            "release",
            "create",
            tag,
            "-R",
            FORK,
            "--target",
            commit,
            "--draft",
            "--prerelease",
            "--latest=false",
            "--title",
            f"Paseo Bun {version} Linux and Windows · {commit[:12]}",
            "--notes",
            f"Linux and Windows x64 desktop and CLI built from {commit}. "
            "Bun native AOT, Elysia and Tauri v2. Verify the matching SHA-256 file before use. "
            "Windows uses an unsigned MinGW launcher and Windows Bun AOT. "
            "CLI, launcher versions, UI host, daemon and plugin lifecycle tested under Wine. Native WebView2 and ConPTY untested.",
        )
    if uploading:
        run("gh", "release", "upload", tag, "-R", FORK, "--clobber", *map(str, assets))
        info = release_info(tag)
        if not info or info["target_commitish"] != commit or not info["draft"]:
            raise RuntimeError("Unable to verify draft release")
        if {a["name"]: a["digest"] for a in info["assets"]} != {
            p.name: d for p, d in assets.items()
        }:
            raise RuntimeError("Uploaded assets do not match local files")
        run("gh", "release", "edit", tag, "-R", FORK, "--draft=false", "--latest=false")
        info = release_info(tag)
    if (
        not info
        or info["draft"]
        or not info["prerelease"]
        or info["target_commitish"] != commit
    ):
        raise RuntimeError("Release was not published as expected")
    if {a["name"] for a in info["assets"]} != {p.name for p in assets}:
        raise RuntimeError("Published asset set incomplete")
    if uploading:
        if {a["name"]: a["digest"] for a in info["assets"]} != {
            p.name: d for p, d in assets.items()
        }:
            raise RuntimeError("Published asset digests do not match local files")
    else:
        print(f"Keeping the existing release for {commit[:12]}", flush=True)
    ref = run(
        "git",
        "ls-remote",
        "--exit-code",
        ORIGIN,
        "refs/tags/" + tag,
        "refs/tags/" + tag + "^{}",
    )
    if ref.splitlines()[-1].split()[0] != commit:
        raise RuntimeError("Published tag points to the wrong commit")
    return info["html_url"]


def install_published(commit, version, assets=()):
    """Reuse matching local files or fetch the exact pair from the private release."""
    if not re.fullmatch(install_linux.COMMIT, commit) or not re.fullmatch(install_linux.VERSION, version):
        raise ValueError("Invalid desktop release identity")
    tag = f"bun-daily-v{version}-{commit[:12]}"
    info = release_info(tag)
    if not info or info["draft"] or not info["prerelease"] or info["target_commitish"] != commit:
        raise RuntimeError("Expected a published desktop release at the recorded commit")
    digests = {a["name"]: a["digest"] for a in info["assets"]}
    name = f"paseo-bun-desktop-{version}-linux-x64-aot.tar.gz"
    local = {p.name: p for p in assets}
    with tempfile.TemporaryDirectory(prefix="paseo-download-") as tmp:
        paths = []
        for filename in (name, name + ".sha256"):
            if not re.fullmatch("sha256:[a-f0-9]{64}", digests.get(filename) or ""):
                raise RuntimeError(f"Missing release digest for {filename}")
            path = local.get(filename)
            if path is None or digest(path) != digests[filename]:
                path = Path(tmp) / filename
                run("gh", "release", "download", tag, "-R", FORK, "-p", filename, "-O", path)
            paths.append(path)
        return install_linux.install(*paths, commit, version, digests)


def finish_release(commit, version, upstream, url, assets=()):
    baseline = dict(commit=commit, upstream=upstream, url=url, version=version)
    auto = (STATE / "auto-install").is_file()
    if auto:
        record("baseline.json", **baseline, install_pending=True)
        report("Installing Linux desktop and CLI", commit=commit, url=url)
        install_published(commit, version, assets)
    record("baseline.json", **baseline)
    delivery = telegram_notify.build_event(
        "Build succeeded", version=version, commit=commit, url=url, installed=auto
    )
    report("Published", commit=commit, url=url, telegram=delivery, installed=auto)


def sync(root, seed, mode):
    try:
        return run_pipeline(root, seed, mode)
    except MergeConflict:
        raise  # The per-commit conflict alert owns this case.
    except Exception as error:
        stage = read("status.json").get("stage", "setup")
        details = {"failed_stage": stage, "error": str(error)[:2000]}
        if mode == "daily":
            details["telegram"] = telegram_notify.build_event(
                "Build failed", step=stage, error=type(error).__name__
            )
        report("Failed", **details)
        raise


def run_pipeline(root, seed, mode):
    report("Checking private fork and upstream")
    check_private()
    head = remote_main()
    branch, upstream = tip(
        run(
            "git",
            "ls-remote",
            "--heads",
            UPSTREAM,
            "refs/heads/*-bun",
            "refs/heads/*-tp",
        )
    )
    last = read("baseline.json")
    if mode == "daily" and last.get("install_pending") and last.get("commit") == head:
        finish_release(head, last["version"], last["upstream"], last["url"])
        if last["upstream"] == upstream:
            return
    if (
        mode != "verify"
        and last.get("commit") == head
        and last.get("upstream") == upstream
    ):
        report("Unchanged", commit=head, upstream=upstream)
        return
    report("Merging", branch=branch, upstream=upstream, base=head)
    repo = checkout(root, seed, head, upstream, branch)
    try:
        changed = integrate(repo, upstream, branch)
    except MergeConflict as conflict:
        pair = {"base": head, "upstream": upstream}
        delivery = "disabled for preview"
        if mode == "daily":
            previous = read("notified.json")
            if pair.items() <= previous.items():
                delivery = "already sent"
            else:
                delivery = telegram_notify.send(
                    FORK, branch, head, upstream, conflict.paths
                )
                if delivery == "sent":
                    record("notified.json", **pair)
        report(
            "Merge conflict",
            branch=branch,
            files=conflict.paths,
            telegram=delivery,
            **pair,
        )
        raise
    commit = git(repo, "rev-parse", "HEAD")
    version = json.loads(git(repo, "show", "HEAD:packages/desktop-bun/package.json"))[
        "version"
    ]
    if mode == "check":
        report("Preview only", branch=branch, commit=commit, version=version)
        return
    if not changed and last.get("commit") == head and mode == "daily":
        # A branch rename or rewind which introduced no new commits.
        record("baseline.json", commit=head, upstream=upstream, url=last.get("url"))
        report("Already integrated", commit=head)
        return
    if mode == "daily":
        telegram_notify.build_event("Building", version=version, source=branch, commit=commit)
    if shutil.disk_usage(root).free < 9 * 1024**3:
        raise RuntimeError("Less than 9 GiB available in temporary storage")
    report("Preparing isolated build", commit=commit, version=version)
    work = root / "work"
    work.mkdir()
    git(repo, "branch", "daily-candidate", commit)
    run(
        "git",
        "clone",
        "--no-local",
        "--depth=1",
        "-q",
        "--single-branch",
        "--no-tags",
        "--branch",
        "daily-candidate",
        repo,
        work / "src",
    )
    os.sched_setaffinity(0, sorted(os.sched_getaffinity(0))[:4])
    sandbox.provision(work)
    for phase in ("prepare", "build", "verify"):
        report(phase, commit=commit)
        sandbox.execute(work, phase)
    linux = artifacts(work / "src", commit, version)
    # Keep only verified archives and checksums before allocating a Wine prefix,
    # Windows compiler and second Rust target. The merge clone holds the same commit.
    assets = {}
    for path, checksum in linux.items():
        assets[path.rename(root / path.name)] = checksum
    shutil.rmtree(work)
    windows = root / "windows"
    windows.mkdir()
    assets = assets | windows_assets(windows, repo, commit, version, assets)
    if mode == "verify":
        report("Verified without publishing", commit=commit)
        return
    report("Publishing", commit=commit)
    check_private()
    if remote_main() != head:
        raise RuntimeError(
            "Private main advanced during verification. Will retry from the new base"
        )
    if changed:
        git(repo, "push", "origin", f"{commit}:refs/heads/main")
    if remote_main() != commit:
        raise RuntimeError("Could not confirm published main")
    url = release(commit, version, assets)
    finish_release(commit, version, upstream, url, assets)


def cleanup():
    # Only recover our own abandoned job directory, never an arbitrary /tmp entry.
    pointer = STATE / "active.json"
    path = Path(read("active.json").get("path", "."))
    if pointer.exists():
        if path.parent != Path("/tmp") or not re.fullmatch(
            PREFIX + r"[a-z0-9_]{8}", path.name
        ):
            raise RuntimeError("Unexpected temporary directory")
        if path.exists():
            if path.is_symlink() or path.stat().st_uid != os.getuid():
                raise RuntimeError("Unexpected owner or symlink")
            shutil.rmtree(path)
        pointer.unlink()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("daily", "check", "verify", "cleanup", "install", "rollback"))
    parser.add_argument("--archive-dir", type=Path, help="Local cache for the install command")
    args = parser.parse_args()
    os.umask(0o077)
    STATE.mkdir(parents=True, exist_ok=True, mode=0o700)
    with (STATE / "lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print("Another run is active")
            return
        cleanup()
        if args.mode == "cleanup":
            return
        if args.mode == "rollback":
            install_linux.rollback()
            return
        if args.mode == "install":
            check_private()
            last = read("baseline.json")
            tag = last.get("url", "").rsplit("/", 1)[-1]
            match = re.fullmatch(rf"bun-daily-v({install_linux.VERSION})-([0-9a-f]{{12}})", tag)
            if not match or match[2] != last.get("commit", "")[:12]:
                raise RuntimeError("No recorded desktop release")
            assets = args.archive_dir.iterdir() if args.archive_dir else ()
            install_published(last["commit"], match[1], assets)
            if last.pop("install_pending", False):
                last.pop("time", None)
                record("baseline.json", **last)
            return
        start = now()
        if args.mode == "daily":
            if not 4 <= start.hour < 6 or read("completed.json").get("date") == str(
                start.date()
            ):
                print("Outside the daily window or already completed today")
                return
            stop = start.replace(hour=6, minute=0, second=0, microsecond=0)

            def deadline(*_):
                raise TimeoutError("End of daily build window")

            signal.signal(signal.SIGALRM, deadline)
            signal.alarm(max(1, int((stop - start).total_seconds()) - 30))
        root = Path(tempfile.mkdtemp(prefix=PREFIX, dir="/tmp"))
        record("active.json", path=str(root))
        try:
            seed = Path(
                os.environ.get(
                    "PASEO_SEED",
                    str(Path.home() / "Documents/paseo-positron"),
                )
            )
            sync(root, seed, args.mode)
            if args.mode == "daily":
                record("completed.json", date=str(start.date()))
        except MergeConflict as conflict:
            # sync already recorded the paths and delivery status. Keep the job failed.
            raise SystemExit(str(conflict)) from None
        finally:
            signal.alarm(0)
            cleanup()


if __name__ == "__main__":
    main()
