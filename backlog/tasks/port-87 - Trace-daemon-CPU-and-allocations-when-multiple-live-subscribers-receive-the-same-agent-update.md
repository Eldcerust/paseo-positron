---
id: PORT-87
title: >-
  Trace daemon CPU and allocations when multiple live subscribers receive the
  same agent update
status: Done
assignee: []
created_date: '2027-01-02T08:13:07Z'
updated_date: '2027-01-02T08:17:50Z'
field_updated_at:
  status: '2027-01-02T08:17:50.827Z'
  content: '2027-01-02T08:17:50.827Z'
labels: []
dependencies: []
ordinal: 87000
workflow_history:
  - at: '2027-01-02T08:13:07Z'
    status: To Do
  - at: '2027-01-02T08:13:24Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T08:17:50Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Each session repeated schema validation before per-source routing. Bun replay checked all 4096 ordered timeline events per sink. Median 16-session dispatch CPU 63.44 ms before, 18.01 ms after. Gross allocations 116.7 to 41.8 MB. No network or RSS inference.
<!-- SECTION:FINAL_SUMMARY:END -->
