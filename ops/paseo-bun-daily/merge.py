"""Three-way merge for version metadata, independent edits and moved lines."""

import difflib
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


def independent_edits(base, ours, theirs):
    """Combine disjoint token spans only. Never choose a side for competing replacements."""

    def tokenize(text):
        return re.findall(r"\w+|[^\w\s]|\s+", text)

    original = tokenize(base)
    if len(original) > 1500:
        return None
    changes = []
    for side in (ours, theirs):
        tokens = tokenize(side)
        matcher = difflib.SequenceMatcher(None, original, tokens, autojunk=False)
        for op, a, b, i, j in matcher.get_opcodes():
            if op == "equal":
                continue
            change = (a, b, tokens[i:j])
            if change in changes:
                continue
            if any(not (end < a or b < start) for start, end, _ in changes):
                return None
            changes.append(change)
    for a, b, replacement in sorted(changes, reverse=True):
        original[a:b] = replacement
    return "".join(original)


TAURI = "packages/desktop-bun/src-tauri/"
VERSIONS = {TAURI + f for f in ("Cargo.toml", "Cargo.lock", "tauri.conf.json")}
VERSIONS.update(["packages/desktop-bun/package.json", "package-lock.json"])
HUNK = re.compile(
    r"^<<<<<<< [^\n]*\n(.*?)^\|{7} [^\n]*\n(.*?)^=======\n(.*?)^>>>>>>> [^\n]*\n",
    re.MULTILINE | re.DOTALL,
)


def resolve(name, content):
    def combine(match):
        ours, base, theirs = match.groups()
        if ours == base or theirs == ours:
            return theirs
        if theirs == base:
            return ours
        if name in VERSIONS and all(
            re.fullmatch(
                r'\s*"?version"?\s*[:=]\s*"\d+\.\d+\.\d+(?:-bun\.\d+)?"[,]?\s*', value
            )
            for value in (ours, base, theirs)
        ):
            return theirs
        if name.endswith((".ts", ".tsx", ".js", ".rs", ".py")) and base.strip():
            merged = independent_edits(base, ours, theirs)
            if merged is not None:
                return merged
        return match[0]

    return HUNK.sub(combine, content)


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
            "merge.conflictStyle=diff3",
            "merge",
            "--no-ff",
            "--no-commit",
            "--no-edit",
            oid,
        ],
        check=False,
    )
    if result.returncode:
        conflicts = git(repo, "diff", "--name-only", "--diff-filter=U", "-z").split(
            "\0"
        )
        if not conflicts[0]:
            result.check_returncode()
        for name in conflicts:
            if not name:
                continue
            file = repo / name
            stages = git(repo, "ls-files", "-u", "--", name).splitlines()
            if len(stages) != 3 or not all(x.startswith("100") for x in stages):
                continue
            if (
                not file.is_file()
                or file.is_symlink()
                or file.stat().st_size > 8_000_000
            ):
                continue
            try:
                content = file.read_text()
            except UnicodeError:
                continue
            resolved = resolve(name, content)
            if resolved == content or re.search(
                r"^(?:<{7}|>{7}|={7})", resolved, re.MULTILINE
            ):
                continue
            if file.suffix == ".json":
                json.loads(resolved)
            file.write_text(resolved)
            git(repo, "add", "--", name)
            print("Automatically reconciled", name, flush=True)
        pending = git(repo, "diff", "--name-only", "--diff-filter=U")
        if pending:
            raise RuntimeError("Unresolved conflicts, publication blocked:\n" + pending)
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
