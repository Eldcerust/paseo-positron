import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { createTempDirSync } from "../test-utils/temp-dir.js";
import path from "node:path";
import { afterEach, describe, expect, it, vi, test } from "vitest";
import { resolvePaseoCliBinDir, resolvePaseoCliExecutablePath } from "./paseo-cli-path.js";

const originalPaseoCli = process.env.PASEO_CLI;

afterEach(() => {
  if (originalPaseoCli === undefined) {
    delete process.env.PASEO_CLI;
  } else {
    process.env.PASEO_CLI = originalPaseoCli;
  }
});

describe("paseo-cli-path", () => {
  it("resolves executable and bin dir from PASEO_CLI", () => {
    const cliPath = path.join(path.sep, "opt", "paseo", "bin", "paseo");
    process.env.PASEO_CLI = `  ${cliPath}  `;

    expect(resolvePaseoCliExecutablePath()).toBe(path.resolve(cliPath));
    expect(resolvePaseoCliBinDir()).toBe(path.dirname(path.resolve(cliPath)));
  });

  it("returns null when PASEO_CLI is unset or blank without resolving @getpaseo/cli", () => {
    delete process.env.PASEO_CLI;
    expect(resolvePaseoCliExecutablePath()).toBeNull();
    expect(resolvePaseoCliBinDir()).toBeNull();

    process.env.PASEO_CLI = "   ";
    expect(resolvePaseoCliExecutablePath()).toBeNull();
    expect(resolvePaseoCliBinDir()).toBeNull();
  });
});
test("native terminals prefer the bundled paseo-tp and still find older releases", () => {
  const root = createTempDirSync("native cli ");
  const ext = process.platform === "win32" ? ".exe" : "";
  const legacy = join(root, `paseo${ext}`);
  const current = join(root, `paseo-tp${ext}`);
  try {
    vi.stubGlobal("process", {
      ...process,
      versions: { ...process.versions, v8: "0.0.0" },
      execPath: join(root, `paseo-worker${ext}`),
      env: { ...process.env, PASEO_CLI: "" },
    });
    expect(resolvePaseoCliExecutablePath()).toBeNull();
    writeFileSync(legacy, "");
    expect(resolvePaseoCliExecutablePath()).toBe(legacy);
    writeFileSync(current, "");
    expect(resolvePaseoCliExecutablePath()).toBe(current);
    process.env.PASEO_CLI = legacy;
    expect(resolvePaseoCliExecutablePath()).toBe(legacy);
  } finally {
    vi.unstubAllGlobals();
  }
});
