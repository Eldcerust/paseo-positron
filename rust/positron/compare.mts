// Run with Bun from the repository root after building the protocol package.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const mode = process.argv[2];
if (!mode) {
  const run = (rust: boolean) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [
          ...(process.versions.bun ? [] : ["--import", "tsx"]),
          process.argv[1],
          rust ? "rust" : "typescript",
        ],
        { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 },
      ),
    );
  const baseline = run(false),
    candidate = run(true);
  for (const [i, result] of baseline.entries()) assert.deepEqual(candidate[i], result, "Case " + i);
  assert.equal(candidate.length, baseline.length);
  console.log("Identical outputs for", baseline.length, "cases");
  process.exit(0);
}
type TestExports = Record<string, (...args: number[]) => number>;
const calls = new Set<string>();
const instances: TestExports[] = [];
if (mode === "typescript") {
  await import("./disable.cjs");
} else {
  // Observe the actual default loader in both source and built workspace imports.
  WebAssembly.Instance = new Proxy(WebAssembly.Instance, {
    construct(target, args) {
      const instance = Reflect.construct(target, args) as WebAssembly.Instance;
      const original = instance.exports as TestExports;
      if (!original.sidechain) return instance;
      const exports = { ...original };
      instances.push(exports);
      for (const name of ["sidechain", "lines", "width", "shaping", "compact", "fuzzy"]) {
        exports[name] = (...params: number[]) => {
          const value = original[name](...params);
          if (value !== -1 && !Number.isNaN(value)) calls.add(name);
          return value;
        };
      }
      return { exports };
    },
  });
}
const {
  scoreMatch,
  preparePathMatcher,
  preparePathScorer,
  prepareTextFieldsMatchClass,
  prepareTextFieldsScorer,
  fuzzyPolicyForToken,
} = await import("../../packages/protocol/src/search/text-match");
const { prepareMixedLineReader, findLineEnd } =
  await import("../../packages/app/src/components/markdown/block-scan");
const { createCachedAsciiTextMetrics, requiresShaping } =
  await import("../../packages/app/src/git/diff-document/text-measurement");
const { withClaudeReplayHistory } =
  await import("../../packages/server/src/server/agent/providers/claude/transcript-history");
const results: unknown[] = [];
let seed = 1;
const random = (n: number) => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed % n;
};
const string = (alphabet: string, n: number) =>
  Array.from({ length: n }, () => alphabet[random(alphabet.length)]).join("");
for (let i = 0; i < 6000; i++) {
  const token = string("abc312", 4 + random(15));
  const index = random(token.length);
  const typo = token.slice(0, index) + "z" + token.slice(index + 1);
  const q = i % 2 ? token : token.slice(0, 2) + "_" + token.slice(2);
  const path =
    string("a./🙂/ß_Z", random(10)) +
    [
      typo,
      token.split("").join("-"),
      string("aBC12~\t. ", 40),
      token.split("").join(" . "),
      token.toUpperCase(),
    ][i % 5];
  const fields = [path, typo];
  results.push([
    preparePathMatcher(q)(path),
    preparePathScorer(q)(path),
    scoreMatch(token, path, { fuzzy: fuzzyPolicyForToken(token) ?? undefined }),
    prepareTextFieldsMatchClass(token, { typoTolerant: true })(fields),
    prepareTextFieldsScorer(token, { typoTolerant: true })(fields),
  ]);
}
for (const n of [0, 1, 2, 127, 128, 129, 16383, 16384, 65535, 65536]) {
  const query = "a".repeat(Math.min(n, 129));
  const path = "a-".repeat(n) + "xyz";
  results.push([
    preparePathScorer(query + "x_z")(path),
    prepareTextFieldsScorer(query + "b", { typoTolerant: true })([path]),
  ]);
}
const widths = createCachedAsciiTextMetrics({
  glyphIds: () => [1],
  measure: (s) => s.charCodeAt(0) / 13,
});
for (const n of [511, 512, 513, 4096, 65024, 65025, 65535, 65536]) {
  const prefix = "a".repeat(n);
  for (const suffix of ["", "--", "::", "++", "=>", "<-", "\t", "\0", "👩‍💻", "\ud800"]) {
    const line = prefix + suffix;
    results.push([requiresShaping(line), widths.measure(line), widths.measure(line)]);
  }
  const source = "\rX" + string("abc\n\r😄", n - 2);
  const reader = prepareMixedLineReader(source);
  if (mode === "rust" && n >= 4096 && n < 65536) assert.ok(reader);
  let count = 0;
  for (let from = 0; from < source.length; ) {
    const line = findLineEnd(source, from, true);
    if (reader) assert.deepEqual(reader(from), line);
    from = line.nextLineStart;
    count++;
  }
  results.push(count);
}
const dir = mkdtempSync(join(tmpdir(), "positron-parity-"));
const file = join(dir, "fixture.jsonl");
const records = [
  '{"isSidechain":true,"agentId":"a"}',
  '{"isSidechain":true,"agentId":"a","agentId":"b"}',
  '{"isSidechain":true,"agentId":"🌿"}',
  '{"isSidechain":true,"agentId":""}',
  String.raw`{"isSidecha\u0069n":true,"agentId":"\u0063"}`,
  '{"isSidechain":true,"agentId":"bad",}',
  '{"nested":{"isSidechain":true,"agentId":"bad"}}',
  JSON.stringify({ pad: "x".repeat(44000), agentId: "late", isSidechain: true }),
  JSON.stringify({ pad: "x".repeat(65536), agentId: "big", isSidechain: true }),
  '{"isSidechain":true,"agentId":"last"}',
];
try {
  writeFileSync(file, records.join("\r\n"));
  await withClaudeReplayHistory(file, async (h) => {
    assert.deepEqual(
      h.subagents.map((s) => s.agentId),
      ["a", "b", "🌿", "", "c", "late", "big", "last"],
    );
    results.push(await Array.fromAsync(h.parentEntries));
    for (const s of h.subagents) results.push([s.agentId, await Array.fromAsync(s.entries)]);
  });
} finally {
  unlinkSync(file);
  rmdirSync(dir);
}
if (mode === "rust") {
  assert.equal(
    calls.size,
    6,
    "One or more kernels did not return a successful result: " + [...calls],
  );
  console.error("Exercised", [...calls].join(", "));
  // A trapped kernel must retry the current operation in TS and stay disabled.
  assert.ok(instances.length);
  let traps = 0;
  for (const exports of instances)
    exports.shaping = () => {
      traps++;
      throw new Error("simulated trap");
    };
  assert.equal(requiresShaping("a".repeat(1024)), false);
  assert.equal(requiresShaping("a".repeat(1024) + "=="), true);
  assert.equal(traps, 1);
}
console.log(JSON.stringify(results));
