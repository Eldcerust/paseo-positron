import { existsSync } from "node:fs";
import { dirname, join, resolve as resolvePath } from "node:path";

export function resolveExternalProcessPath(filePath: string): string {
  return filePath.replace(/\.asar(?=[/\\]|$)/, ".asar.unpacked");
}

export function resolvePaseoCliBinDir(): string | null {
  const cliExecutable = resolvePaseoCliExecutablePath();
  return cliExecutable ? dirname(cliExecutable) : null;
}

export function resolvePaseoCliExecutablePath(): string | null {
  const configuredCli = process.env.PASEO_CLI?.trim();
  if (configuredCli) {
    return resolvePath(configuredCli);
  }

  if (process.versions.v8 === "0.0.0") {
    const ext = process.platform === "win32" ? ".exe" : "";
    const execDir = dirname(process.execPath);
    for (const name of ["paseo-tp", "paseo", "hexu-server", "hexud"]) {
      const sibling = join(execDir, `${name}${ext}`);
      if (existsSync(sibling)) {
        return sibling;
      }
    }
    return null;
  }
  return null;
}
