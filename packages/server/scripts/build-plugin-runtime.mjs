// Bundles what a native Paseo build needs to run external plugins under an installed Node.js:
// the plugin compiler worker, the plugin process, their IPC preload, esbuild and TypeScript.
//
// Usage: node scripts/build-plugin-runtime.mjs --outdir <dir>

import { cp, mkdir, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { build } from "esbuild";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const { values } = parseArgs({ options: { outdir: { type: "string" } } });
if (!values.outdir) throw new Error("--outdir requires a directory");
const outDir = path.resolve(values.outdir);

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });
await Promise.all(
  ["compiler-worker", "plugin-process", "native-ipc"].map((name) =>
    build({
      entryPoints: [path.join(packageRoot, `src/server/plugins/${name}.ts`)],
      bundle: true,
      format: "esm",
      platform: "node",
      target: "node22",
      // Loaded from the copied node_modules/ through createRequire.
      external: ["esbuild", "typescript"],
      // Bundled CommonJS dependencies call require() for Node built-ins.
      banner: {
        js: 'import { createRequire as __pluginRuntimeCreateRequire } from "node:module"; const require = __pluginRuntimeCreateRequire(import.meta.url);',
      },
      outfile: path.join(outDir, `${name}.mjs`),
      logLevel: "warning",
    }),
  ),
);

const packageRequire = createRequire(path.join(packageRoot, "package.json"));
const esbuildPackage = packageRequire.resolve("esbuild/package.json");
const platformPackage = `@esbuild/${process.platform}-${process.arch}`;
const packages = {
  esbuild: esbuildPackage,
  [platformPackage]: createRequire(esbuildPackage).resolve(`${platformPackage}/package.json`),
  typescript: packageRequire.resolve("typescript/package.json"),
};
for (const [name, manifest] of Object.entries(packages)) {
  await cp(path.dirname(manifest), path.join(outDir, "node_modules", name), {
    recursive: true,
    dereference: true,
    // The plugin compiler loads only TypeScript's main module.
    filter: (source) =>
      name !== "typescript" ||
      !source.includes(`${path.sep}lib${path.sep}`) ||
      path.basename(source) === "typescript.js",
  });
}
