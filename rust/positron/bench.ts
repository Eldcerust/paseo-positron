import { execFileSync } from "node:child_process";
import {
  preparePathScorer,
  prepareTextFieldsMatcher,
} from "../../packages/protocol/src/search/text-match";
import {
  findLineEnd,
  prepareMixedLineReader,
} from "../../packages/app/src/components/markdown/block-scan";
import {
  requiresShaping,
  createCachedAsciiTextMetrics,
} from "../../packages/app/src/git/diff-document/text-measurement";

function bench(name: string, fn: () => number) {
  if (process.argv[2] && !name.startsWith(process.argv[2])) return;
  const times = [];
  let checksum = 0;
  for (let i = -5; i < 21; i++) {
    const start = performance.now();
    checksum = fn();
    if (i >= 0) times.push(performance.now() - start);
  }
  console.log(
    JSON.stringify({
      name,
      checksum,
      ms: times.sort((a, b) => a - b)[10],
      peakKiB: process.resourceUsage().maxRSS,
    }),
  );
}
const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 })
    .trim()
    .split("\n");
const titles = git("log", "--format=%s").map((t) => ["paseo", t, "main", "positron"]);
const paths = git("ls-files");
if (!process.argv[2]) console.log(titles.length, paths.length);
bench("history", () =>
  titles.filter(prepareTextFieldsMatcher("termnial", { typoTolerant: true })).length);
bench("paths", () => paths.filter(preparePathScorer("termnial")).length);
for (const eol of ["\r\n", "\n", "\r"]) {
  const source = ("code line" + eol).repeat(5400) + "\r";
  bench("markdown " + JSON.stringify(eol), () => {
    const reader = prepareMixedLineReader(source);
    let sum = 0;
    for (let i = 0; i < source.length; ) {
      const line = reader?.(i) ?? findLineEnd(source, i, true);
      sum += line.contentEnd;
      i = line.nextLineStart;
    }
    return sum;
  });
}
const metrics = createCachedAsciiTextMetrics({
  glyphIds: () => [1],
  measure: (c) => c.charCodeAt(0) / 13,
});
const line = "const x = a + b;".repeat(256);
bench("diff", () => {
  let sum = 0;
  for (let i = 0; i < 256; i++) if (!requiresShaping(line)) sum += metrics.measure(line);
  return sum;
});
