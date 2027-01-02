import { execFileSync } from "node:child_process";
import { symlinkSync, cpSync, existsSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dir, "..");
const run = (command: string, args: string[]) =>
  execFileSync(command, args, { cwd: root, stdio: "inherit" });
run(process.execPath, ["run", "build:bun"]);
run("cargo", [
  "build",
  "--release",
  "--locked",
  "--jobs",
  "2",
  "--manifest-path",
  "packages/desktop-bun/src-tauri/Cargo.toml",
]);
const output = path.join(root, "dist/paseo-positron");
const suffix = process.platform === "win32" ? ".exe" : "";
cpSync(
  path.join(root, "packages/desktop-bun/src-tauri/target/release/paseo-positron" + suffix),
  path.join(output, "paseo-positron" + suffix),
);
const info = JSON.parse(readFileSync(path.join(output, "build-info.json"), "utf8"));
const desktopVersion = execFileSync(
  path.join(output, "paseo-positron" + suffix),
  ["--version"],
  { encoding: "utf8" },
);
if (desktopVersion.trim() !== `Paseo Positron Desktop ${info.version}`)
  throw new Error("Desktop version smoke test failed");
cpSync(path.join(root, "docs/bun-desktop.md"), path.join(output, "README-desktop.md"));
if (process.platform === "linux") {
  const applications = path.join(output, "share/applications");
  const icons = path.join(output, "share/icons/hicolor/256x256/apps");
  mkdirSync(applications, { recursive: true });
  mkdirSync(icons, { recursive: true });
  cpSync(
    path.join(root, "packages/desktop-bun/linux/sh.paseo.positron.desktop"),
    path.join(applications, "sh.paseo.positron.desktop"),
  );
  cpSync(
    path.join(root, "packages/desktop/assets/128x128@2x.png"),
    path.join(icons, "sh.paseo.positron.png"),
  );
  cpSync(
    path.join(root, "packages/desktop-bun/linux/install-desktop.sh"),
    path.join(output, "install-desktop.sh"),
  );
}
const archive = `paseo-positron-${info.version}-${process.platform}-${process.arch}-aot.tar.gz`;
writeFileSync(
  path.join(output, "desktop-info.json"),
  JSON.stringify({ ...info, shell: "tauri-v2", uiHost: "elysia", archive }, null, 2) + "\n",
);
const archivePath = path.join(root, "dist", archive);
let archiveRoot = path.join(root, "dist");
if (process.platform === "darwin") {
  archiveRoot = path.join(root, "dist/desktop-macos");
  rmSync(archiveRoot, { recursive: true, force: true });
  const contents = path.join(archiveRoot, "paseo-positron/Paseo Positron.app/Contents");
  mkdirSync(path.join(contents, "Resources"), { recursive: true });
  cpSync(
    path.join(root, "packages/desktop/assets/icon.icns"),
    path.join(contents, "Resources/icon.icns"),
  );
  cpSync(output, path.join(contents, "Resources/runtime"), {
    recursive: true,
    verbatimSymlinks: true,
  });
  // PORT-120: a daemon that survives an app swap still spawns process.execPath
  // at the old location. Keep this relative alias inside the signed runtime.
  symlinkSync("paseo-positron-cli", path.join(contents, "Resources/runtime/paseo-bun"));
  mkdirSync(path.join(contents, "MacOS"));
  cpSync(path.join(output, "paseo-positron"), path.join(contents, "MacOS/paseo-positron"));
  writeFileSync(
    path.join(contents, "Info.plist"),
    `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>CFBundleIconFile</key><string>icon.icns</string><key>CFBundleExecutable</key><string>paseo-positron</string><key>CFBundleIdentifier</key><string>sh.paseo.positron</string><key>CFBundleDisplayName</key><string>Paseo Positron</string><key>CFBundleName</key><string>Paseo Positron</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>${info.version}</string><key>CFBundleVersion</key><string>${info.version}</string><key>NSHighResolutionCapable</key><true/></dict></plist>`,
  );
  run("codesign", ["--force", "--sign", "-", path.dirname(contents)]);
}
execFileSync("tar", ["-C", archiveRoot, "-czf", path.relative(root, archivePath), "paseo-positron"], {
  cwd: root,
  stdio: "inherit",
});
writeFileSync(
  archivePath + ".sha256",
  `${createHash("sha256").update(readFileSync(archivePath)).digest("hex")}  ${archive}\n`,
);
console.log(`Desktop distribution: ${archivePath}`);

// The installed host runner owns publication. Sandboxed builds have their own
// empty home and publish only after the outer runner verifies the full build.
if (
  process.platform === "linux" &&
  process.arch === "x64" &&
  process.env.PASEO_POSITRON_LOCAL_ONLY !== "1" &&
  process.env.PASEO_BUN_LOCAL_ONLY !== "1"
) {
  const host = path.join(homedir(), ".local/share/paseo-bun-daily");
  const checkout = path.join(host, "checkout");
  if (existsSync(checkout) && readFileSync(checkout, "utf8").trim() === root) {
    run("/usr/bin/python3", ["-B", path.join(host, "publish_local.py"), process.execPath]);
  }
}
