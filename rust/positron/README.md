# Positron Rust acceleration

All five ports are enabled by default. The desktop, mobile and server builds use the same Rust module compiled to WebAssembly. [Platform checks and limits](PLATFORMS.md) cover the local Android, iOS, Windows, Linux and macOS builds. The benchmarks below show lower peak memory in search and higher peaks for some rendering workloads.

## Build and rollback

Ordinary builds consume [the generated TypeScript payload](../../packages/protocol/src/generated/positron-wasm.ts). After editing Rust, run [build.mjs](build.mjs) without flags to regenerate it. Review and include both changes together. For a byte comparison use the generating Rust toolchain (1.101.0) with the `wasm32-unknown-unknown` target. From the repository root run the following checks.

```sh
node rust/positron/build.mjs --check
npm run build --workspace @getpaseo/protocol
cargo test --locked --manifest-path rust/positron/Cargo.toml
bun rust/positron/compare.mts
node --import tsx rust/positron/compare.mts
bun rust/positron/platform-smoke.ts
```

The [TypeScript bridge](../../packages/protocol/src/positron-rust.ts) initializes lazily in Bun and Node. Browsers with a document compile asynchronously because some Android WebViews reject synchronous compilation on the main thread. Calls made during initialization, on engines without Wasm, or under a blocking content security policy use the existing TypeScript code. A trap retires that instance and retries in TypeScript. Each instance shares a 128 KiB scratch area across synchronous calls. Total memory includes the module, stack, allocator and JS output. The bridge refreshes typed views after memory growth.

To turn off all five in a new process use `bun --preload ./rust/positron/disable.cjs` or `node --import ./rust/positron/disable.cjs` before the entry point. To turn off selected ports, set `globalThis.__positronDisabled = ["markdown", "diff"]` in a preload or a script before the app loads. Valid names are `transcript`, `history`, `paths`, `markdown` and `diff`. Each realm reads its setting once. Packaged applications require a new bundle for a permanent change. No persistent indexes, settings or wire messages change.

## Code changes

The reference revision is `a74513202`. Use `git show a74513202:packages/protocol/src/search/text-match.ts` to inspect the unmodified search implementation. The original algorithms also remain at each linked call site for fallback.

### PORT-126 · Transcript indexing · transcript

[Previously](../../packages/server/src/server/agent/providers/claude/transcript-history.ts), `handleSingleChunkSidechainLine` decoded and parsed a complete candidate line with `parseRecord(buffer.toString("utf8", start, end))`. Only two fields affect the first indexing pass. [Rust sidechain_range](src/lib.rs) borrows the top-level agent ID and checks the boolean flag with Serde. It returns the byte offset and length as two 16-bit fields. JS decodes the ID from the original buffer and keeps its existing file offsets. The original 1 MiB reads, descriptor ownership, yield checks and full replay parser remain in place.

Split lines, final unterminated lines, records at least 64 KiB long and ambiguous metadata such as duplicate keys or escaped IDs use the existing parser. The shared prefilter now checks for ASCII Unicode escapes across chunk boundaries. This fixes the previously failing escaped-key regression even with Rust disabled. The benchmark measures indexing only. The earlier native FFI prototype used a different harness and its memory saving did not reproduce in this integrated Wasm path.

### PORT-127 · History matching · history

[Previously](../../packages/protocol/src/search/text-match.ts), `matchFuzzy` and `hasFuzzyMatch` scanned words and called `boundedEditDistance` with reusable Int32 rows. [Rust first_fuzzy and distance](src/search.rs) scan lowercased UTF-16, track three 132-byte rows and compare both allowed prefixes. The first qualifying word wins. Two low result bits hold distance. A negative result is a miss. JS retains normalization, exact and substring matches, subsequence priority, transposition-only policy and score aggregation. Queries over 128 code units, combined inputs at least 65,536 units long and budgets outside one or two edits stay in JS.

### PORT-128 · Directory scoring · paths

[Previously](../../packages/protocol/src/search/text-match.ts), `matchCompactPath` built a second JS string with `compactString(path)` and ran `matchLower`. [Rust compact_score](src/search.rs) folds ASCII letters and removes separators in the scratch copy. It returns tier, compact offset and subsequence spread. JS still maps offsets to the original path, prioritizes direct matches and sorts directory entries. Rust only handles compact queries up to 128 units and combined inputs below 16,384. The path benchmark excludes directory traversal and Git calls.

### PORT-129 · Markdown scanning · markdown

[Previously](../../packages/app/src/components/markdown/source.ts), the fast scan called [findLineEnd](../../packages/app/src/components/markdown/block-scan.ts) for every line. With rare carriage returns, repeated searches for the other delimiter can scan the same suffix many times. [Rust line_ends](src/layout.rs) walks UTF-16 once and replaces consumed input with delimiter offsets. Each scan owns its copied offsets so later calls cannot invalidate them. JS handles table jumps, fences, parsing and rendering. Only inputs from 4,096 through 65,535 units containing CR are eligible. A first CR paired with the first LF stays on the old path. Ordinary LF-only chat is unaffected.

### PORT-130 · Diff layout · diff

[Previously](../../packages/app/src/git/diff-document/text-measurement.ts), `requiresShaping` used an ASCII class table and `createCachedAsciiTextMetrics.measure` accumulated character widths. [Rust needs_shaping and width](src/layout.rs) handle runs from 512 through 65,535 units. UTF-8 encoding detects non-ASCII text, which requires shaping. JS handles non-ASCII widths, cache misses, font calls and glyph coverage. Rust adds cached double-precision widths in source order. Cold caches and unsupported lengths keep the existing behavior.

## Measurements and limits

Apple Silicon macOS, Bun 1.5.0, Rust 1.101.0. Each cell shows the median over five fresh processes. The text benchmark warms up five times and takes the median of 21 iterations per process. Peak RSS includes startup and fixture data. Markdown cases run in the listed order in one process per mode, so their peaks are cumulative. Small differences can reflect normal allocator noise.

| Workload                                               | TypeScript ms | Wasm ms | TypeScript peak MiB | Wasm peak MiB |
| ------------------------------------------------------ | ------------: | ------: | ------------------: | ------------: |
| Index 32,000 synthetic sidechain records               |         32.97 |   31.46 |               43.41 |         42.39 |
| Typo search over 8,231 commit titles                   |          6.40 |    6.34 |               47.67 |         45.30 |
| Score 11,782 tracked paths                             |          5.15 |    4.15 |               39.39 |         37.20 |
| CRLF control, JS in both modes                         |         0.103 |   0.106 |               26.42 |         26.63 |
| 5,400 LF lines and one final CR                        |         3.327 |   0.184 |               27.66 |         30.81 |
| 5,400 CR lines and one final CR                        |         3.369 |   0.192 |               30.34 |         32.53 |
| 256 shaping and warm width checks on 4,096 ASCII units |         2.746 |   2.089 |               23.53 |         26.28 |

To repeat, run each pair five times. For [bench.ts](bench.ts) replace `paths` with `history`, `markdown` or `diff` to isolate other workloads. Divide peak KiB by 1,024. The [transcript fixture](transcript-bench.mts) is generated separately to keep its allocations out of the measured process.

```sh
bun rust/positron/transcript-bench.mts generate
bun --preload ./rust/positron/disable.cjs rust/positron/transcript-bench.mts
bun rust/positron/transcript-bench.mts rust
bun --preload ./rust/positron/disable.cjs rust/positron/bench.ts paths
bun rust/positron/bench.ts paths
```

The TypeScript control loads the same bundle with the ports disabled. Peak RSS differences cannot establish a whole-app memory saving. The transcript fixture is synthetic and these runs exclude network, rendering and daemon idle costs.
