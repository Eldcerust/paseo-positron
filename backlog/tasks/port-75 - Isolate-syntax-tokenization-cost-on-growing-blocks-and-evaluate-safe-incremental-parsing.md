---
id: PORT-75
title: >-
  Isolate syntax tokenization cost on growing blocks and evaluate safe
  incremental parsing
status: Done
assignee: []
created_date: '2027-01-02T07:53:52Z'
updated_date: '2027-01-02T07:55:27Z'
field_updated_at:
  status: '2027-01-02T07:55:27.279Z'
  content: '2027-01-02T07:55:27.279Z'
labels: []
dependencies: []
ordinal: 75000
workflow_history:
  - at: '2027-01-02T07:53:52Z'
    status: To Do
  - at: '2027-01-02T07:54:06Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T07:55:27Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Warm 30 calls for 60 TS lines took 2.1 ms total. StreamTokenizer buffers incomplete lines until end, which terminates reuse. Chromium CPU samples instead point to element creation, React Native Web props and style work.
<!-- SECTION:FINAL_SUMMARY:END -->
