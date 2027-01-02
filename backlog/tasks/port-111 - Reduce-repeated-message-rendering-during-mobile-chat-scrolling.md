---
id: PORT-111
title: Reduce repeated message rendering during mobile chat scrolling
status: In Progress
assignee: []
created_date: '2027-01-02T09:08:48Z'
updated_date: '2027-01-02T13:09:06Z'
field_updated_at:
  content: '2027-01-02T13:09:06.468Z'
labels:
  - mobile
  - performance
dependencies: []
priority: high
ordinal: 111000
workflow_history:
  - at: '2027-01-02T09:08:48Z'
    status: To Do
  - at: '2027-01-02T09:56:19Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Scrolling up and down through the same chat can make every message appear to render again. Revisit the same rows in long idle and streaming chats on iOS and Android. Distinguish React commits, virtualized remounts and WebView repaints before choosing a fix.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Capture per-message render and mount counts and frame times over repeated passes with text, code and tool history.
- [ ] #2 Verify unchanged visible messages avoid redundant work and returning rows display without flashes, jumps or stale content.
- [ ] #3 Compare before and after on both platforms and preserve bounded memory, scroll position and live updates.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Stabilized TanStack Virtual 3.13.21 getItemKey while virtual history is unchanged. A Node microbenchmark over 10,000 unchanged rows and 100 setOptions/getTotalSize cycles after warmup counted 1,000,000 extra estimates with a new callback per cycle and zero with a stable callback. This measures estimation work only. Added an unchanged-history regression check. 20 strategy unit tests and 34 browser tests passed. Still need device frame, mount and memory traces on repeated scroll passes.

Build 25 candidate. On the Android emulator, two opposite swipes in a 65-turn synthetic chat produced 34 frames, all marked janky by gfxinfo (median 73 ms, p95 129 ms). This small sample includes emulator overhead. Profile React commits and WebView rendering on hardware before closing.

After Build 25, indexed anchor IDs lazily per virtual history snapshot and skipped deduplication and sorting when the default range suffices. In Chromium a tracked visible row in a 200-row timeline received no extra renderer calls on a three-row scroll and return. All 35 browser and 20 unit checks passed. This does not cover remounts beyond overscan or device frame times.

Build 26. The compact WebView initially mounts ten recent items plus turn alignment, with normal paging and automatic fill. Seven history-window tests passed. In the 65-turn synthetic chat the first 11 DOM rows survived scrolling to 131 rows and back. A separate instrumented run counted React StreamRow calls on seven original rows during prepends. Subsequent movement inside the loaded window did not increase the counts. Check footer and layout identity on prepend. Long histories still grow the mounted window.

After Build 26, traced the memoized StreamRow in a separate Chromium run with 20 initial rows and a pending inline question. Loading older pages to 132 rows rerendered nine original assistant rows because each completed footer referenced the entire history, a shifted index and a new timing object. The footer now holds only the response span needed for copying and compares items by identity and timing by value. Repeating the same run rerendered zero of those nine rows. One user row updated correctly when its previous neighbor appeared. No additional calls on subsequent scrolling inside loaded history. The production bundles were instrumented only in Playwright. All 47 layout cases, 37 row, footer and live-turn browser cases, and app typecheck passed. Confirm physical scrolling with mixed tool and code rows and measure memory growth.

Build 27 includes the footer fix. On the software-rendered Android emulator, two opposite swipes gave 37 janky frames out of 39 (median 77 ms, p95 150 ms). The React render improvement does not establish smoother device scrolling. Repeat with hardware GPU traces and long mixed histories.

Prepending history rerendered 1 of 20 original rows, down from 10. No original assistant rows rerendered. See docs/performance/build27/README.md for recorded traces.

Preserved per-host transform identity on unrelated registry changes. 1,000 synthetic rows over 10 updates went from 10,000 repeat transforms to zero, median 13.179 to 0.536 ms. See docs/performance/timeline-projection. Physical scroll and frame tracing still pending.
<!-- SECTION:NOTES:END -->

## Investigation notes

Start in `packages/app/src/agent-stream/strategy-web.tsx`. Compare the virtual history rows (overscan 8) with the mounted history and live head. Track stable message IDs through each range change and profile `stream-row.tsx`.
