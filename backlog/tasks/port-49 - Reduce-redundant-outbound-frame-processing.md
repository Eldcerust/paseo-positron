---
id: PORT-49
title: Reduce redundant outbound frame processing
status: Done
assignee: []
created_date: '2027-01-02T06:07:33Z'
updated_date: '2027-01-02T06:12:45Z'
field_updated_at:
  status: '2027-01-02T06:12:45.981Z'
  content: '2027-01-02T06:12:45.981Z'
labels: []
dependencies: []
ordinal: 49000
workflow_history:
  - at: '2027-01-02T06:07:33Z'
    status: To Do
  - at: '2027-01-02T06:08:21Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T06:12:45Z'
    checked: {ac: [1]}
  - at: '2027-01-02T06:12:45Z'
    from: In Progress
    status: Done
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Reduce duplicate buffer reads without weakening logical or physical capacity checks and verify ordered delivery
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Read bufferedAmount once per decision. Alternating old/new/new/old twice under Bun 1.5, 12 measured samples per mode. Ordered agent burst producer median 38.92 to 37.06 ms and terminal 8.35 to 7.22 ms. Gross allocated bytes 52.61 to 51.63 million and 30.40 to 28.35 million. No reliable peak queue benefit. Getter-count regression and physical socket tests passed. Monitoring itself reads the optimized accessor, so treat timing as directional.
<!-- SECTION:FINAL_SUMMARY:END -->
