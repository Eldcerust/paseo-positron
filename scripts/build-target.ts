import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dir, "..");
const dist = path.join(root, "dist");
const mobile = path.join(root, "mobile-shell");
const desktopHosts = {
  "macos-arm64": "darwin-arm64",
  "windows-x64": "win32-x64",
  "linux-x64-cachyos": "linux-x64",
};
const targets = [...Object.keys(desktopHosts), "ios-arm64", "android-arm64"];
const target = process.argv[2];
if (target === "--list") {
  console.log(targets.join("\n"));
  process.exit(0);
}
if (!targets.includes(target)) throw new Error(`Choose one of ${targets.join(", ")}`);
function run(cmd: string, args: string[], cwd = root) {
  execFileSync(cmd, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32" && cmd === "npm",
    env: { ...process.env, PASEO_POSITRON_LOCAL_ONLY: "1" },
  });
}
mkdirSync(dist, { recursive: true });
if (Object.hasOwn(desktopHosts, target)) {
  const host = desktopHosts[target as keyof typeof desktopHosts];
  if (host !== `${process.platform}-${process.arch}`) {
    throw new Error(`${target} needs a ${host} host for native Bun AOT`);
  }
  run(process.execPath, ["run", "build:desktop:bun"]);
  run(process.execPath, [
    process.platform === "win32" ? "scripts/test-bun-windows.ts" : "scripts/test-bun.ts",
  ]);
} else {
  if (target === "ios-arm64" && process.platform !== "darwin") {
    throw new Error("The iOS device target requires macOS with Xcode");
  }
  run("npm", ["run", "build:app-deps"]);
  run("npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], mobile);
  run("bash", ["build-web"], mobile);
  const version = JSON.parse(
    readFileSync(path.join(mobile, "src-tauri/tauri.conf.json"), "utf8"),
  ).version;
  let source: string;
  if (target === "ios-arm64") {
    run("bash", ["build-ios-xcode"], mobile);
    source = `paseo-rust-ios-${version}.ipa`;
  } else {
    run("bash", ["build-android", "--arm64-only"], mobile);
    source = `paseo-rust-android-arm64-${version}.apk`;
  }
  const name = `paseo-${target}-${version}${path.extname(source)}`;
  const output = path.join(dist, name);
  copyFileSync(path.join(mobile, source), output);
  const hash = createHash("sha256").update(readFileSync(output)).digest("hex");
  writeFileSync(output + ".sha256", `${hash}  ${name}\n`);
  console.log(output);
}
