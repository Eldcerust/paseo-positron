---
id: PORT-38
title: Attribute Bun idle RSS to native memory regions
status: Done
assignee: []
created_date: '2027-01-01T19:12:19Z'
updated_date: '2027-01-01T19:14:20Z'
field_updated_at:
  status: '2027-01-01T19:14:20.193Z'
  content: '2027-01-01T19:14:20.193Z'
labels: []
dependencies: []
ordinal: 38000
workflow_history:
  - at: '2027-01-01T19:12:19Z'
    status: In Progress
  - at: '2027-01-01T19:14:20Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Measure macOS memory regions and test runtime tradeoffs under matched load
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
macOS arm64 Bun 1.5 reports footprint under memoryUsage.rss. vmmap 139.9 MiB vs 208.7 MiB ps RSS after wake. Added separate OS metric. 125 MiB dirty App-Specific Tag 1, generated JIT code 800 KiB dirty. No JIT 125.7 MiB footprint but startup CPU 738 to 976 ms and SharedArrayBuffer absent in HTTP fixture. Warm thresholds 5000/10000 138.9 MiB and mixed CPU 32.57 to 34.81 us. DFG off 143.9 MiB. Keep defaults.
<!-- SECTION:FINAL_SUMMARY:END -->
