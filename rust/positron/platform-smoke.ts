// Bundle for a browser or run with the target Bun. Exercise the Wasm bridge
// directly so a platform silently falling back to JS fails this check.
import {
  browserRustReady,
  rustCompact,
  rustFuzzy,
  rustLines,
  rustShaping,
  rustWidth,
  sidechainRange,
} from "@getpaseo/protocol/positron-rust";
import { preparePathScorer, prepareTextFieldsMatcher } from "@getpaseo/protocol/search/text-match";

function check(ok: boolean, name: string) {
  if (!ok) throw new Error("Positron Rust check failed for " + name);
}

function verify() {
  const encoder = new TextEncoder();
  const line = encoder.encode('..{"agentId":"日本","isSidechain":true}..');
  const range = sidechainRange?.(line, 2, line.length - 2);
  check(range === ((12 << 16) | 6), "transcript byte range");
  check(
    rustFuzzy?.("terminal", "🌿 termnial", 2) === ((3 << 2) | 1),
    "transposition and UTF-16 offset",
  );
  check(rustCompact?.("abc", "a_b/C") === 0, "compact path");
  check(rustLines?.("a\r\n🌿\rb\n")?.join(",") === "1,5,7", "mixed line endings");
  check(rustShaping?.("x => y") === true && rustShaping("plain text") === false, "shaping");
  check(rustWidth?.("abc", new Float64Array(128).fill(1.25)) === 3.75, "width");
  check(rustWidth?.("🌿", new Float64Array(128)) === undefined, "width fallback");
  check(
    prepareTextFieldsMatcher("termnial", { typoTolerant: true })(["terminal"]),
    "history integration",
  );
  check(preparePathScorer("abc")("a_b/C") !== null, "path integration");
  console.log("PASS positron-rust 6/6");
}
if (browserRustReady)
  browserRustReady.then(verify).catch((error) => {
    setTimeout(() => {
      throw error;
    }, 0);
  });
else verify();
