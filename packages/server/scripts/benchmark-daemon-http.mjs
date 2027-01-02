// Run with Bun in each checkout. The load generator runs in a separate process
// so its JSON parsing and HTTP client CPU are excluded from the daemon sample.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const paths = {
  health: ["health"],
  status: ["status"],
  mixed: ["health", "status", "files/download", "status"],
};
async function load(port, kind, count) {
  const routes = paths[kind];
  const times = [];
  const start = performance.now();
  await Promise.all(
    Array.from({ length: 8 }, async (_, lane) => {
      for (let i = lane; i < count; i += 8) {
        const route = routes[i % routes.length];
        const t = performance.now();
        const response = await fetch("http://127.0.0.1:" + port + "/api/" + route);
        const body = await response.json();
        times.push(performance.now() - t);
        if (route === "files/download") {
          assert.equal(response.status, 400);
          assert.equal(body.error, "Missing download token");
        } else {
          assert.equal(response.status, 200);
          assert.equal(body.status, route === "health" ? "ok" : "server_info");
        }
      }
    }),
  );
  const elapsed = performance.now() - start;
  times.sort((a, b) => a - b);
  console.log(
    JSON.stringify({
      rps: (count * 1000) / elapsed,
      p50: times[Math.floor(count * 0.5)],
      p95: times[Math.floor(count * 0.95)],
      p99: times[Math.floor(count * 0.99)],
    }),
  );
}
async function benchmark() {
  const { createTestPaseoDaemon } = await import("../src/server/test-utils/paseo-daemon.ts");
  const daemon = await createTestPaseoDaemon({ relayEnabled: false });
  try {
    const run = async (kind, count) => {
      const cpu = process.cpuUsage();
      const { stdout } = await promisify(execFile)(
        process.execPath,
        [fileURLToPath(import.meta.url), "--load", String(daemon.port), kind, String(count)],
        { timeout: 60000 },
      );
      const { user, system } = process.cpuUsage(cpu);
      return { kind, count, cpuUs: (user + system) / count, ...JSON.parse(stdout) };
    };
    await run("mixed", 4000);
    for (const kind of Object.keys(paths)) console.log(JSON.stringify(await run(kind, 16000)));
  } finally {
    await daemon.close();
  }
}
if (process.argv[2] === "--load")
  await load(process.argv[3], process.argv[4], Number(process.argv[5]));
else await benchmark();
