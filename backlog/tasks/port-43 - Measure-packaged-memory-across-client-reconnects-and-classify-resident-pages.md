---
id: PORT-43
title: Measure packaged memory across client reconnects and classify resident pages
status: Done
assignee: []
created_date: '2027-01-01T19:28:39Z'
updated_date: '2027-01-01T19:32:37Z'
field_updated_at:
  status: '2027-01-01T19:32:37.619Z'
  content: '2027-01-01T19:32:37.619Z'
labels: []
dependencies: []
ordinal: 43000
workflow_history:
  - at: '2027-01-01T19:28:39Z'
    status: In Progress
  - at: '2027-01-01T19:32:37Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Separate resident mapped code from private memory and measure post-disconnect retention under repeated client load
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added --reconnects to benchmark-daemon-worker.mjs. Mac arm64 packaged worker, 15 s idle, two 100-connection batches on one client ID and 32 distinct IDs. Every provider list matched, and health and fresh connection passed after the 90s grace period. Control footprints 64.3/76.4/75.4/74.2 then 66.8 MiB after 95s wait. RSS 131.4 to 144.1 MiB. No linear growth across batches established. Separate AOT build idle trim 1s after last grace cleanup went 67.1 to 65.1 MiB but RSS stayed at 152.0 MiB, no production timer added. First run affected by concurrent compiler paging excluded. Fixed vmmap parser to skip reserved rows, verified fresh unswapped idle run 63.9 MiB footprint, 130.2 MiB RSS, WebKit Malloc 31.4 MiB dirty and App-Specific Tag 1 15.7 MiB dirty. Clean __BUN and __BUN_CODE mappings 13.0 and 20.7 MiB resident. vmmap category totals include shared mappings and cannot be subtracted from ps RSS.
<!-- SECTION:FINAL_SUMMARY:END -->
