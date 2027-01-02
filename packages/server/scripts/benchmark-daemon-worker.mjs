// macOS: bun benchmark-daemon-worker.mjs [--long] [--http] [--reconnects] [--terminal | --reopen] <executable> <daemon-worker.js>
// Supply the packaged worker path for the AOT dispatcher. A direct worker needs no script.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { listTerminalWorkerRecords } from "../src/terminal/terminal-worker-record.ts";
import { DaemonClient } from "../src/server/test-utils/daemon-client.ts";

const run = promisify(execFile);
const args = process.argv.slice(2);
const idleSeconds = args.includes("--long") ? 60 : 15;
const measureHttp = args.includes("--http");
const measureReconnects = args.includes("--reconnects");
const measureTerminal = args.includes("--terminal") || args.includes("--reopen");
const command = args.filter(
  (arg) => !["--long", "--http", "--reconnects", "--terminal", "--reopen"].includes(arg),
);
assert(process.platform === "darwin" && command.length > 0);
const home = await mkdtemp(join(tmpdir(), "paseo-worker-"));
try {
  await measureWorker();
} finally {
  await rm(home, { recursive: true, force: true, maxRetries: 3 });
}

// macOS ps reports cumulative CPU in hundredths of a second. Use long enough
// runs to amortize rounding and keep the HTTP load generator outside the worker.
async function cpuMilliseconds(pid) {
  const { stdout } = await run("/bin/ps", ["-o", "time=", "-p", pid]);
  const match = stdout.trim().match(/^(\d+):(\d+\.\d+)$/);
  assert(match, stdout);
  return (Number(match[1]) * 60 + Number(match[2])) * 1000;
}

async function httpSamples(pid, address) {
  const script = fileURLToPath(new URL("./benchmark-daemon-http.mjs", import.meta.url));
  const port = new URL(`http://${address}`).port;
  const load = async (kind, count) => {
    const before = await cpuMilliseconds(pid);
    const { stdout } = await run(process.execPath, [script, "--load", port, kind, String(count)], {
      timeout: 60000,
    });
    const cpuUs = (((await cpuMilliseconds(pid)) - before) * 1000) / count;
    return { kind, count, cpuUs, ...JSON.parse(stdout) };
  };
  await load("mixed", 4000);
  const results = [];
  for (const kind of ["mixed", "health", "status"]) results.push(await load(kind, 32000));
  return results;
}

async function measureWorker() {
  const ready = Promise.withResolvers();
  const start = performance.now();
  const worker = Bun.spawn([...command, "--no-relay", "--no-web-ui"], {
    cwd: home,
    env: {
      HOME: home,
      PATH: process.env.PATH,
      TMPDIR: tmpdir(),
      NODE_ENV: "production",
      PI_COMMAND: join(home, "missing-pi"),
      PASEO_HOME: home,
      PASEO_LISTEN: "127.0.0.1:0",
      PASEO_LAN_DISCOVERY: "false",
      PASEO_VOICE_MODE_ENABLED: "false",
      PASEO_DICTATION_ENABLED: "false",
    },
    stdout: "ignore",
    stderr: "inherit",
    ipc(message) {
      if (message.type === "paseo:ready") ready.resolve(message.listen);
    },
  });
  const timeout = setTimeout(() => ready.reject(new Error("Worker readiness timeout")), 30000);
  const heartbeat = setInterval(() => {
    if (worker.exitCode === null) worker.send({ type: "paseo:supervisor-heartbeat" });
  }, 1000);
  worker.exited.then((code) => ready.reject(new Error(`Worker exited with code ${code}`)));
  try {
    const address = await ready.promise;
    const readyMs = performance.now() - start;
    assert.match(address, /^127\.0\.0\.1:\d+$/);
    const health = async () => {
      const response = await fetch(`http://${address}/api/health`);
      assert.equal((await response.json()).status, "ok");
    };
    await health();
    const pid = String(worker.pid);
    const providers = await queryProviders(address, "clid_worker_benchmark");
    assert(providers.includes("claude") && providers.includes("codex"));
    await Bun.sleep(idleSeconds * 1000);
    const idle = await memorySample(pid);
    const idleTerminalWorkers = await sampleTerminalWorkers();
    await health();
    const reconnects = measureReconnects
      ? await reconnectSamples(pid, address, providers)
      : undefined;
    await health();
    const http = measureHttp ? await httpSamples(pid, address) : undefined;
    const terminal = measureTerminal ? await firstTerminal(address, "work") : undefined;
    let afterClose;
    if (args.includes("--reopen")) {
      await Bun.sleep(35000);
      afterClose = {
        daemon: await memorySample(pid),
        workers: await sampleTerminalWorkers(),
        reopen: await firstTerminal(address, "reopen"),
      };
      await health();
    }
    console.log(
      JSON.stringify({
        readyMs,
        idleSeconds,
        ...idle,
        idleTerminalWorkers,
        providers,
        reconnects,
        http,
        terminal,
        afterClose,
      }),
    );
  } finally {
    clearTimeout(timeout);
    clearInterval(heartbeat);
    if (worker.exitCode === null) {
      worker.send({ type: "paseo:graceful-shutdown", keepAgents: false, keepTerminals: false });
    }
    const force = setTimeout(() => worker.kill("SIGKILL"), 10000);
    const code = await worker.exited;
    clearTimeout(force);
    assert.equal(code, 0);
  }
}

async function queryProviders(address, clientId) {
  const client = new DaemonClient({ url: `ws://${address}/ws`, clientId });
  try {
    await client.connect();
    const snapshot = await client.getProvidersSnapshot({ cwd: home });
    return snapshot.entries.map((entry) => entry.provider).sort();
  } finally {
    await client.close();
  }
}

async function memorySample(pid) {
  const { stdout: rss } = await run("/bin/ps", ["-o", "rss=", "-p", pid]);
  const { stdout: map } = await run("/usr/bin/vmmap", ["-summary", pid]);
  const footprint = map.match(/^Physical footprint:\s+(\S+)/m)?.[1];
  assert(footprint && Number(rss) > 0);
  // vmmap counts shared mappings differently from ps. Keep region values separate.
  const regions = {};
  for (const line of map.split("\n")) {
    if (line.includes("(reserved)")) continue;
    const match = line.match(
      /^(App-Specific Tag 1|WebKit Malloc|__BUN_CODE|__BUN_DATA|__BUN|__TEXT(?:\.\d+)?)\s+\S+\s+(\S+)\s+(\S+)\s+(\S+)/,
    );
    if (match) regions[match[1]] = { resident: match[2], dirty: match[3], swapped: match[4] };
  }
  return { footprint, rssKiB: Number(rss), regions };
}

async function reconnectSamples(pid, address, expected) {
  const samples = [];
  for (const count of [100, 200]) {
    for (let i = 0; i < 100; i++) {
      assert.deepEqual(await queryProviders(address, "clid_worker_benchmark"), expected);
    }
    samples.push({ sameClientConnections: count, ...(await memorySample(pid)) });
  }
  for (let i = 0; i < 32; i++) {
    assert.deepEqual(await queryProviders(address, `clid_worker_extra_${i}`), expected);
  }
  const distinctClients = await memorySample(pid);
  // The server preserves sessions for 90 seconds after a disconnect.
  await Bun.sleep(95000);
  const afterGrace = await memorySample(pid);
  assert.deepEqual(await queryProviders(address, "clid_worker_benchmark"), expected);
  return { samples, distinctClients, afterGrace };
}

async function sampleTerminalWorkers() {
  const records = await listTerminalWorkerRecords(home);
  return Promise.all(
    records.map((file) => {
      if ("error" in file) throw file.error;
      return memorySample(String(file.record.pid));
    }),
  );
}

async function firstTerminal(address, directory) {
  const client = new DaemonClient({ url: `ws://${address}/ws`, clientId: "clid_worker_benchmark" });
  try {
    await client.connect();
    const cwd = join(home, directory);
    await mkdir(cwd);
    const created = await client.createWorkspace({
      source: { kind: "directory", path: cwd },
      title: "memory-benchmark",
    });
    assert(created.workspace?.id, created.error ?? "No workspace returned");
    const start = performance.now();
    const result = await client.createTerminal(cwd, "memory-benchmark", undefined, {
      workspaceId: created.workspace.id,
      command: "/bin/cat",
      args: [],
    });
    const firstTerminalMs = performance.now() - start;
    assert(result.terminal?.id, result.error ?? "No terminal returned");
    try {
      if (args.includes("--reopen") && directory === "work") {
        await Bun.sleep(35000);
        const list = await client.listTerminals(undefined, undefined, {
          workspaceId: created.workspace.id,
        });
        assert(list.terminals.some((terminal) => terminal.id === result.terminal.id));
      }
      const workers = await sampleTerminalWorkers();
      assert.equal(workers.length, 1);
      return { firstTerminalMs, workers };
    } finally {
      const killed = await client.killTerminal(result.terminal.id);
      assert(!killed.error, killed.error);
    }
  } finally {
    await client.close();
  }
}
