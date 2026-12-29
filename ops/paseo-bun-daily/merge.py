"""Stop on Git conflicts. Align desktop metadata only after a clean merge."""

import json
import re
import subprocess


def git(root, *args, check=True):
    return subprocess.run(
        ["git", "-C", root, *args], check=check, stdout=subprocess.PIPE, text=True
    ).stdout.strip()


def tip(refs):
    # Only follow numbered Bun/Turbopaseo branches, never upstream Electron main.
    candidates = []
    for row in refs.splitlines():
        oid, ref = row.split()
        name = ref.removeprefix("refs/heads/")
        m = re.fullmatch(r"(\d+)\.(\d+)\.(\d+)-(bun|tp)", name)
        if m:
            candidates.append(
                (tuple(map(int, m.groups()[:3])), m[4] == "bun", name, oid)
            )
    if not candidates:
        raise ValueError("No numbered Bun or TP source branch found")
    return max(candidates)[2:]


TAURI = "packages/desktop-bun/src-tauri/"


class MergeConflict(RuntimeError):
    def __init__(self, paths):
        self.paths = paths
        super().__init__(f"Merge blocked by conflicts in {len(paths)} file(s)")


def align_version(repo):
    version = json.loads((repo / "packages/desktop-bun/package.json").read_text())[
        "version"
    ]
    if not re.fullmatch(r"\d+\.\d+\.\d+(?:-bun\.\d+)?", version):
        raise ValueError(f"Unsupported desktop version {version}")
    root = json.loads((repo / "package.json").read_text())["version"]
    if root != version.split("-")[0]:
        raise ValueError("Bun and upstream package versions disagree")
    patterns = {
        "Cargo.toml": r'(?m)^(version = ")[^"]+(")$',
        "Cargo.lock": r'(?m)^(name = "paseo-bun-desktop"\nversion = ")[^"]+(")$',
        "tauri.conf.json": r'(?m)^(\s*"version":\s*")[^"]+(",?)$',
    }
    for file, pattern in patterns.items():
        path = repo / TAURI / file
        if path.is_symlink() or not path.resolve().is_relative_to(repo.resolve()):
            raise ValueError("Unexpected desktop metadata path")
        text = path.read_text()
        new, count = re.subn(pattern, lambda m: m[1] + version + m[2], text, count=1)
        if not count:
            raise ValueError(f"Missing version in {file}")
        if new != text:
            path.write_text(new)
            git(repo, "add", "--", TAURI + file)
    return version


def integrate(repo, oid, branch):
    contained = subprocess.run(
        ["git", "-C", repo, "merge-base", "--is-ancestor", oid, "HEAD"], check=False
    )
    if contained.returncode == 0:
        return False
    if contained.returncode != 1:
        contained.check_returncode()
    result = subprocess.run(
        [
            "git",
            "-C",
            repo,
            "-c",
            "rerere.enabled=false",
            "-c",
            "rerere.autoupdate=false",
            "merge",
            "--no-ff",
            "--no-commit",
            "--no-edit",
            oid,
        ],
        check=False,
    )
    if result.returncode:
        conflicts = subprocess.check_output(
            ["git", "-C", repo, "diff", "--name-only", "--diff-filter=U", "-z"]
        )
        if conflicts:
            raise MergeConflict(
                conflicts.decode(errors="replace").rstrip("\0").split("\0")
            )
        result.check_returncode()
    align_version(repo)
    git(
        repo,
        "diff",
        "--cached",
        "--check",
        "--",
        "packages/app/src",
        "packages/desktop-bun",
    )
    git(repo, "commit", "-m", f"Sync Paseo Bun from {branch} at {oid[:12]}")
    return True
