"""Verify the final Positron mobile archives on macOS, including re-signed IPAs."""
import argparse
import hashlib
from pathlib import Path
import plistlib
import subprocess
import tempfile
import zipfile


def check_clients(binary, platform):
    folder = Path(__file__).resolve().parent / "tools-clients"
    for name in ("pill-hub", "shell-yeah", "workspace-links-fork"):
        source = (folder / (name + ".js")).read_bytes()
        if not source or source not in binary:
            raise SystemExit(f"{platform} missing exact {name} client")


def check_ios(archive):
    root = "Payload/PaseoPositron.app/"
    info = plistlib.loads(archive.read(root + "Info.plist"))
    binary = archive.read(root + info["CFBundleExecutable"])
    check_clients(binary, "iOS")
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "app"
        path.write_bytes(binary)
        commands = subprocess.check_output(
            ["xcrun", "otool", "-arch", "arm64", "-l", path], text=True
        )
        uuid = subprocess.check_output(["xcrun", "dwarfdump", "--uuid", path], text=True)
    print("iOS build", info["CFBundleVersion"], uuid.splitlines()[0].split()[1])
    if not any("cmd LC_RPATH" in cmd and "path @executable_path/Frameworks (offset " in cmd
               for cmd in commands.split("Load command ")):
        raise SystemExit("Missing arm64 Frameworks runpath")
    if "name @rpath/FlareKeep.dylib " in commands and root + "Frameworks/FlareKeep.dylib" not in archive.namelist():
        raise SystemExit("FlareKeep dependency has no matching Frameworks/FlareKeep.dylib")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ipa", type=Path)
    parser.add_argument("apk", type=Path)
    args = parser.parse_args()
    for path in (args.ipa, args.apk):
        with zipfile.ZipFile(path) as archive:
            bad = archive.testzip()
            if bad:
                raise SystemExit(f"Damaged archive member {bad}")
            if path == args.ipa:
                check_ios(archive)
            else:
                check_clients(archive.read("lib/arm64-v8a/libapp_lib.so"), "Android")
        print(hashlib.sha256(path.read_bytes()).hexdigest(), path)


if __name__ == "__main__":
    main()
