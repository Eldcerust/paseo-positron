---
id: PORT-53
title: Defer avoidable speech startup work if safe
status: Done
assignee: []
created_date: '2027-01-02T06:07:36Z'
updated_date: '2027-01-02T06:15:35Z'
field_updated_at:
  status: '2027-01-02T06:15:35.540Z'
  content: '2027-01-02T06:15:35.540Z'
labels: []
dependencies: []
ordinal: 53000
workflow_history:
  - at: '2027-01-02T06:07:36Z'
    status: To Do
  - at: '2027-01-02T06:15:35Z'
    from: To Do
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Stop recurring 3 s speech polling after model readiness or disablement. Preserve automatic download semantics and recover if a model is installed manually after failure. Fake timers verified zero pending checks and recovery without a second download. All 10 speech tests passed.
<!-- SECTION:FINAL_SUMMARY:END -->
