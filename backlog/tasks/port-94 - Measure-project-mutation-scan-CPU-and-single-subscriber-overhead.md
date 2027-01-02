---
id: PORT-94
title: Measure project mutation scan CPU and single subscriber overhead
status: Done
assignee: []
created_date: '2027-01-02T08:25:33Z'
updated_date: '2027-01-02T08:26:58Z'
field_updated_at:
  status: '2027-01-02T08:26:58.970Z'
  content: '2027-01-02T08:26:58.970Z'
labels: []
dependencies: []
ordinal: 94000
workflow_history:
  - at: '2027-01-02T08:25:33Z'
    status: In Progress
  - at: '2027-01-02T08:26:58Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bun synthetic warm registry, 2500 active records and no visible rows. Intermediate ID array raised gross allocation from ~244 to 288 kB per dense single-subscriber removal after warmup.
<!-- SECTION:FINAL_SUMMARY:END -->
