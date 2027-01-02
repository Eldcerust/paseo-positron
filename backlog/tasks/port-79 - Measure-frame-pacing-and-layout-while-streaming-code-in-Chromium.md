---
id: PORT-79
title: Measure frame pacing and layout while streaming code in Chromium
status: Done
assignee: []
created_date: '2027-01-02T08:00:45Z'
updated_date: '2027-01-02T08:03:22Z'
field_updated_at:
  status: '2027-01-02T08:03:22.919Z'
  content: '2027-01-02T08:03:22.919Z'
labels: []
dependencies: []
ordinal: 79000
workflow_history:
  - at: '2027-01-02T08:00:45Z'
    status: To Do
  - at: '2027-01-02T08:01:02Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T08:03:22Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Production React in headless Chromium. Appended 60 TS lines one per animation frame, forced a scroll-height read and followed the tail. At 1500 existing lines median forced layout and scroll work was 11.2 ms and 34 of 60 intervals exceeded 25 ms. At 500 lines median layout was 4.5 ms.
<!-- SECTION:FINAL_SUMMARY:END -->
