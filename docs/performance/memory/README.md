# Memory regression measurements

## Terminal uploads (PORT-122)

The Vitest fixture blocked the first upload and enqueued ten synthetic 8 MiB files. Each reader sampled process.memoryUsage().arrayBuffers immediately after allocating its payload. The baseline from 967fcc3df started ten reads. The revised queue started one. See terminal.jsonl for the maximum increase from the starting sample, in bytes. The fixture measures JavaScript buffers only. OS clipboard storage and upload transport copies are outside its scope.

Run the file-paste queue, drop routing and terminal emulator browser test files individually. Keep clipboard access inside the gesture and delay reading browser file bytes until their turn.

## Skill sync and interrupted recovery (PORT-123)

Run each count in a new Node 24.21.0 process on macOS ARM64 with explicit GC. Create four or 24 skills with one 4 MiB SKILL.md each. Start an add transaction against an empty install root, sync the skills and invoke interrupted recovery with the previous selection. Check that recovery removes the added files. Collect twice before each phase. Sample external memory in bytes every millisecond and at completion. Peak RSS in KiB is the cumulative process high-water mark.

The original code retained full source payloads in the recovery map. The revised version keeps digests and copies with a reusable 64 KiB buffer per open file. External memory sampled during 24-skill recovery fell from 132,869,741 to 8,676,765 bytes. At four skills it fell from 40,593,325 to 7,824,269 bytes. File names, digests and manifest metadata still grow with file count. See skills-before.jsonl and skills-after.jsonl.

## Mermaid metadata (PORT-125)

Chromium headless rendered 50 distinct flowcharts per case through the shipped Mermaid iframe. Each used a unique destination node and a comment padding the source to 250 or 45,000 characters. The harness populated the production cache functions from the successful responses, removed the iframe, looked up all 50 sources once without reinsertion, then measured used JS heap before and after clearing the map with forced GC at each sample. This isolates the cache after unmount and excludes the rest of the chat UI. Raw samples are in mermaid-before.jsonl and mermaid-after.jsonl.

| Source length | Retained bytes before | Retained bytes after | Direct hits before | Direct hits after |
| --- | ---: | ---: | ---: | ---: |
| 250 | 29,908 | 29,908 | 50/50 | 50/50 |
| 45,000 | 4,504,908 | 450,524 | 50/50 | 5/50 |

The limit of 262,144 UTF-16 code units fits five of the larger sources. Old large diagrams may need a fresh render. This is a source budget, not a fixed byte limit. Keep theme and exact source in the key, preserve fetched dimensions and allow rendering when metadata is too large to cache.
