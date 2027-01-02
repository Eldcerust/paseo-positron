// Run fixture generation in a separate process to exclude its allocations.
import { withClaudeReplayHistory } from "../../packages/server/src/server/agent/providers/claude/transcript-history";
import { sidechainRange } from "@getpaseo/protocol/positron-rust";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const file = new URL("./target/synthetic.jsonl", import.meta.url);
const row =
  JSON.stringify({
    type: "assistant",
    agentId: "a",
    isSidechain: true,
    message: { content: "x".repeat(950) },
  }) + "\n";
if (process.argv[2] === "generate") {
  writeFileSync(file, row.repeat(32000));
} else {
  assert.equal(Boolean(sidechainRange), process.argv[2] === "rust");
  const start = performance.now();
  await withClaudeReplayHistory(fileURLToPath(file), async (history) => {
    assert.deepEqual(
      history.subagents.map((agent) => agent.agentId),
      ["a"],
    );
    console.log(
      JSON.stringify({ ms: performance.now() - start, peakKiB: process.resourceUsage().maxRSS }),
    );
  });
}
