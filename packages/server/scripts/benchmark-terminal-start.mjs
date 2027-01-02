// Run on macOS or Linux with the built terminal worker installed.
import { execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { createTestPaseoDaemon } from "../src/server/test-utils/paseo-daemon.ts";
import { listTerminalWorkerRecords } from "../src/terminal/terminal-worker-record.ts";
const lazy = process.argv.includes("--lazy");
const daemon = await createTestPaseoDaemon({ relayEnabled: false, lazyTerminalWorker: lazy });
try {
  async function workers() {
    return (await listTerminalWorkerRecords(daemon.paseoHome)).flatMap((file) =>
      "record" in file ? [file.record.pid] : [],
    );
  }
  await delay(2000);
  const idle = await workers();
  assert.equal(idle.length, lazy ? 0 : 1);
  const idleWorkerKiB = idle.reduce(
    (n, pid) =>
      n + Number(execFileSync("ps", ["-o", "rss=", "-p", String(pid)], { encoding: "utf8" })),
    0,
  );
  const start = performance.now();
  await daemon.daemon.terminalManager.createTerminal({
    workspaceId: "benchmark",
    cwd: daemon.workDir,
  });
  const firstTerminalMs = performance.now() - start;
  assert.equal((await workers()).length, 1);
  console.log(JSON.stringify({ lazy, idleWorkerKiB, firstTerminalMs }));
} finally {
  await daemon.close();
}
