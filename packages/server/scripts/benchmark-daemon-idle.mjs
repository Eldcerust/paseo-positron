// Run once per fresh process with Bun or node --import tsx.
// Default to fixed test providers. --built measures the compiled daemon using
// its provider registry with an isolated home, relay and LAN discovery off.
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

// Keep the SDK, its validators and client buffers out of the measured process.
async function probe(port, cwd) {
  const { DaemonClient } = await import("../src/server/test-utils/daemon-client.ts");
  const client = new DaemonClient({ url: "ws://127.0.0.1:" + port + "/ws" });
  try {
    await client.connect();
    const before = performance.now();
    const snapshot = await client.getProvidersSnapshot({ cwd });
    const firstProviderMs = performance.now() - before;
    assert(snapshot);
    console.log(
      JSON.stringify({
        firstProviderMs,
        snapshotBytes: Buffer.byteLength(JSON.stringify(snapshot)),
      }),
    );
  } finally {
    await client.close();
  }
}
if (process.argv[2] === "--probe") {
  await probe(process.argv[3], process.argv[4]);
} else if (process.argv.includes("--built")) {
  const root = await mkdtemp(join(tmpdir(), "pos-idle-"));
  try {
    const home = join(root, "home");
    const workDir = join(root, "work");
    await Promise.all([mkdir(home), mkdir(workDir)]);
    process.env.HOME = home;
    process.env.PASEO_HOME = home;
    await measure(home, workDir);
  } finally {
    await rm(root, { recursive: true, force: true, maxRetries: 3 });
  }
} else {
  await measure();
}
async function loadBuilt(root, workDir) {
  const { createPaseoDaemon } = await import("../dist/server/server/bootstrap.js");
  const { loadConfig } = await import("../dist/server/server/config.js");
  const { default: pino } = await import("pino");
  const { BuiltinPluginLoader } = await import("../dist/server/server/plugins/builtin/index.js");
  const options = process.argv.includes("--no-builtins")
    ? { builtinPlugins: new BuiltinPluginLoader(undefined, []) }
    : {};
  return async () => {
    const config = loadConfig(root, {
      env: {
        PASEO_LISTEN: "127.0.0.1:0",
        PASEO_RELAY_ENABLED: "false",
        PASEO_DICTATION_ENABLED: "false",
        PASEO_VOICE_MODE_ENABLED: "false",
      },
    });
    const daemon = await createPaseoDaemon(
      {
        ...config,
        listen: "127.0.0.1:0",
        relayEnabled: false,
        lanPairingEnabled: false,
        pluginsEnabled: false,
      },
      pino({ level: "silent" }),
      options,
    );
    await daemon.start();
    const target = daemon.getListenTarget();
    assert.equal(target.type, "tcp");
    return { port: target.port, workDir, close: () => daemon.stop() };
  };
}
// On macOS Bun reports physical footprint through memoryUsage().rss. Sample
// resident pages separately after the timed section to avoid perturbing wake.
async function readOsRssBytes() {
  if (process.platform !== "darwin") return undefined;
  const { stdout } = await promisify(execFile)("/bin/ps", [
    "-o",
    "rss=",
    "-p",
    String(process.pid),
  ]);
  const kib = Number(stdout.trim());
  assert(Number.isFinite(kib) && kib > 0);
  return kib * 1024;
}

async function measure(root, workDir) {
  const initialCpu = process.cpuUsage();
  const started = performance.now();
  const create = root
    ? await loadBuilt(root, workDir)
    : (await import("../src/server/test-utils/paseo-daemon.ts")).createTestPaseoDaemon;
  const loaded = performance.now();
  const daemon = await create({ relayEnabled: false });
  try {
    const health = await fetch("http://127.0.0.1:" + daemon.port + "/api/health");
    assert.equal((await health.json()).status, "ok");
    const healthy = performance.now();
    const startupCpu = process.cpuUsage(initialCpu);
    const args = process.versions.bun ? [] : ["--import", "tsx"];
    const { stdout } = await promisify(execFile)(
      process.execPath,
      [...args, fileURLToPath(import.meta.url), "--probe", String(daemon.port), daemon.workDir],
      { timeout: 30000 },
    );
    const { firstProviderMs, snapshotBytes } = JSON.parse(stdout);
    const samples = [];
    for (let i = 0; i < (process.argv.includes("--long") ? 60 : 15); i++) {
      const before = process.cpuUsage();
      await delay(1000);
      const { user, system } = process.cpuUsage(before);
      const { rss, heapUsed, external } = process.memoryUsage();
      samples.push({ rss, heapUsed, external, cpuUs: user + system });
    }
    const wake = performance.now();
    const afterIdle = await fetch("http://127.0.0.1:" + daemon.port + "/api/health");
    assert.equal((await afterIdle.json()).status, "ok");
    const wakeMs = performance.now() - wake;
    const runtimeRssBytes = process.memoryUsage().rss;
    const osRssBytes = await readOsRssBytes();
    console.log(
      JSON.stringify({
        built: Boolean(root),
        builtins: Boolean(root) && !process.argv.includes("--no-builtins"),
        wakeMs,
        runtimeRssBytes,
        osRssBytes,
        platform: process.platform,
        runtime: process.versions.bun ?? process.version,
        loadMs: loaded - started,
        startupCpuUs: startupCpu.user + startupCpu.system,
        healthMs: healthy - started,
        initMs: healthy - loaded,
        firstProviderMs,
        snapshotBytes,
        samples,
      }),
    );
  } finally {
    await daemon.close();
  }
}
