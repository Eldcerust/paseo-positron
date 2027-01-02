---
id: PORT-83
title: >-
  Trace tab expansion in fenced Markdown and check clipboard fidelity for
  indentation-sensitive code
status: Done
assignee: []
created_date: '2027-01-02T08:05:41Z'
updated_date: '2027-01-02T08:10:54Z'
field_updated_at:
  status: '2027-01-02T08:10:54.867Z'
  content: '2027-01-02T08:10:54.867Z'
labels: []
dependencies: []
ordinal: 83000
workflow_history:
  - at: '2027-01-02T08:05:41Z'
    status: To Do
  - at: '2027-01-02T08:05:57Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T08:10:54Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
MD4C consumed full leading indentation and emitted spaces. Native and shipped web probes both reproduced this on Makefile recipes. The app uses lib/module, so changing src alone does not reach the browser.
<!-- SECTION:FINAL_SUMMARY:END -->
