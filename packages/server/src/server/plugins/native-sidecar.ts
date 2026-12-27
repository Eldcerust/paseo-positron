import { type ChildProcess, spawn, type StdioOptions } from "node:child_process";
import path from "node:path";
import { attachNativeSidecarCodec } from "./native-sidecar-codec.js";

export const isNativeBuild = (): boolean => process.versions.v8 === "0.0.0";

const NODE_REQUIRED =
  "This native Paseo build runs external plugins with Node.js. Install Node.js 22 or newer and put it on the daemon's PATH.";

/**
 * Native binaries cannot evaluate plugin code, so plugin compilation and plugin processes run
 * under the installed Node.js from bundles shipped beside the executable
 * (scripts/build-plugin-runtime.mjs).
 */
export function spawnNativeSidecar(
  entry: "compiler-worker" | "plugin-process",
  stdio: StdioOptions,
): ChildProcess {
  const root = path.join(path.dirname(process.execPath), "plugin-runtime");
  const child = spawn(
    "node",
    ["--import", path.join(root, "native-ipc.mjs"), path.join(root, `${entry}.mjs`)],
    { stdio, windowsHide: true },
  );
  if (child.pid === undefined) {
    child.once("error", () => {});
    throw new Error(NODE_REQUIRED);
  }
  attachNativeSidecarCodec(child);
  return child;
}
