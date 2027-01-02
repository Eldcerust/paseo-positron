---
id: PORT-119
title: >-
  Match desktop title bar to the app theme and remove the visible window border
  on macOS, Windows and Linux
status: To Do
assignee: []
created_date: '2027-01-02T12:03:57Z'
labels: []
dependencies: []
type: enhancement
ordinal: 119000
workflow_history:
  - at: '2027-01-02T12:03:57Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The desktop window has an unwanted black strip across the top and a visible outer border. Extend the active app theme to the top edge so the window blends with the UI on macOS, Windows and Linux. This is separate from the Pill Hub layout issue in PORT-118.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The top edge follows the active light, dark or custom theme at launch and after theme changes, without a fixed black strip or contrasting app-drawn border.
- [ ] #2 Preserve the platform window controls, dragging, resizing, maximize or restore, fullscreen and keyboard controls without overlapping the app header.
- [ ] #3 Check packaged macOS, Windows and Linux builds in normal and maximized or fullscreen states. Capture before and after screenshots and document any unavoidable system-drawn edges.
<!-- AC:END -->
