# Timeline projection measurements

Measured with Vitest on macOS arm64. These are synthetic CPU timings in milliseconds. They exclude the network, React, scrolling and native frame scheduling. Run zero is warm-up in each file.

## PORT-111 · Repeated plugin updates

Use 1,000 distinct ready thought rows and a reasoning transformer returning a single plugin row with empty data. Project once before timing. Publish ten replacement plugin wrappers with new sidebar arrays and a second host. Keep the first host’s transformer registrations unchanged. Project the same rows each time and compare object identities against the initial projection.

The baseline creates a transform per publication, as in 9710ac188. The new path uses createTimelineSelector. Alternate order per run. In results.jsonl the median total across ten updates fell from 13.179 to 0.536 ms. Repeat transformer calls fell from 10,000 to zero. All 10,000 output references were reused. The benchmark deliberately calls projection even when the subscription can now skip the update.

## PORT-113 · Cold workspace history

Each run projects 2,500 new ready thought rows with only an error transformer registered. The input array must be returned unchanged. Compare the selector alone (cold-before.jsonl) with the additional type check and lazy allocation (cold-after.jsonl). The median of ten timed passes fell from 1.640 to 0.0895 ms. This measures an unmatched history and does not establish the cause of a multi-second workspace stall.

Keep both issues open for physical device traces. Regression tests live in packages/app/src/plugins/timeline/selector.test.ts.
