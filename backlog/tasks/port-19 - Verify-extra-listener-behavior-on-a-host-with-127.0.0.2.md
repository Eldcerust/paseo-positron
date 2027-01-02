---
id: PORT-19
title: Verify extra listener behavior on a host with 127.0.0.2
status: Done
assignee: []
created_date: '2027-01-01T16:56:12Z'
updated_date: '2027-01-01T17:17:19Z'
field_updated_at:
  status: '2027-01-01T17:17:19.877Z'
  content: '2027-01-01T17:17:19.877Z'
labels: []
dependencies: []
ordinal: 19000
workflow_history:
  - at: '2027-01-01T16:56:12Z'
    status: To Do
  - at: '2027-01-01T17:14:30Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T17:17:19Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Run bootstrap.smoke.test.ts with the secondary loopback address available
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
All 37 bootstrap.smoke.test.ts checks passed in an isolated local Linux Node 24 container with a working secondary loopback and Claude Code 2.1.358 installed for the shutdown fixtures. Used the working tree server sources, npm ci and a 25 second timeout. No host interface changes.
<!-- SECTION:FINAL_SUMMARY:END -->
