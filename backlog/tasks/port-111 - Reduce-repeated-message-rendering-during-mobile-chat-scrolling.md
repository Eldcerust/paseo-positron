---
id: PORT-111
title: Reduce repeated message rendering during mobile chat scrolling
status: In Progress
updated_date: '2027-01-02T10:21:38Z'
assignee: []
created_date: '2027-01-02T09:08:48Z'
labels: [mobile, performance]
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

## Investigation notes

Start in `packages/app/src/agent-stream/strategy-web.tsx`. Compare the virtual history rows (overscan 8) with the mounted history and live head. Track stable message IDs through each range change and profile `stream-row.tsx`.

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Stabilized TanStack Virtual 3.13.21 getItemKey while virtual history is unchanged. A Node microbenchmark over 10,000 unchanged rows and 100 setOptions/getTotalSize cycles after warmup counted 1,000,000 extra estimates with a new callback per cycle and zero with a stable callback. This measures estimation work only. Added an unchanged-history regression check. 20 strategy unit tests and 34 browser tests passed. Still need device frame, mount and memory traces on repeated scroll passes.

Build 25 candidate. On the Android emulator, two opposite swipes in a 65-turn synthetic chat produced 34 frames, all marked janky by gfxinfo (median 73 ms, p95 129 ms). This small sample includes emulator overhead. Profile React commits and WebView rendering on hardware before closing.

After Build 25, indexed anchor IDs lazily per virtual history snapshot and skipped deduplication and sorting when the default range suffices. In Chromium a tracked visible row in a 200-row timeline received no extra renderer calls on a three-row scroll and return. All 35 browser and 20 unit checks passed. This does not cover remounts beyond overscan or device frame times.

Build 26. The compact WebView initially mounts ten recent items plus turn alignment, with normal paging and automatic fill. Seven history-window tests passed. In the 65-turn synthetic chat the first 11 DOM rows survived scrolling to 131 rows and back. A separate instrumented run counted React StreamRow calls on seven original rows during prepends. Subsequent movement inside the loaded window did not increase the counts. Check footer and layout identity on prepend. Long histories still grow the mounted window.
<!-- SECTION:NOTES:END -->
