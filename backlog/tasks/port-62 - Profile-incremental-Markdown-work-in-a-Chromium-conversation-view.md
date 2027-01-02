---
id: PORT-62
title: Profile incremental Markdown work in a Chromium conversation view
status: Done
assignee: []
created_date: '2027-01-02T07:36:23Z'
updated_date: '2027-01-02T07:40:49Z'
field_updated_at:
  status: '2027-01-02T07:40:49.426Z'
  content: '2027-01-02T07:40:49.426Z'
labels: []
dependencies: []
ordinal: 62000
workflow_history:
  - at: '2027-01-02T07:36:23Z'
    status: In Progress
  - at: '2027-01-02T07:40:49Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Chromium rendered 40 successive additions with 1, 100 and 500 paragraphs. Found repeated math span scans at every block boundary. In a separate pre-parsed 1500-equation fixture, three batches of 12 scans took 161/115/115 ms before and 17/12/11 ms after. These results isolate splitting and exclude Markdown parsing and painting.
<!-- SECTION:FINAL_SUMMARY:END -->
