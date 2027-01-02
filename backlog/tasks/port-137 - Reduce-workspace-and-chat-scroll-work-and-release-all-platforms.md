---
id: PORT-137
title: Reduce workspace and chat scroll work and release all platforms
status: In Progress
assignee: []
created_date: '2027-01-02T17:19:35Z'
labels: [desktop, mobile, performance, release]
dependencies: []
ordinal: 137000
workflow_history:
  - at: '2027-01-02T17:19:35Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reduce repeated layout work while scrolling the sidebar and chat. Build Desktop 34 and Mobile 35 from the same source and publish separate prereleases.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Check scrolling with 3 folders of 2 workspaces and 30 folders of 20 in compact and wide layouts.
- [ ] #2 Verify packaged macOS, Windows and Linux archives.
- [ ] #3 Verify both iOS variants and Android signature continuity.
- [ ] #4 Publish versioned candidates and verify all asset digests.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
107 targeted tests, app type checking, lint and formatting passed. In a synthetic 300px viewport over 120 frames, nested cell geometry reads fell from 1190 to 20 at 1px per frame for 3 × 2 and 7729 to 2884 at 12px per frame for 30 × 20. The iOS simulator and macOS WKWebView both recorded a frame over 20ms on the larger case. Sustained 60 FPS on physical devices remains unverified.
<!-- SECTION:NOTES:END -->
