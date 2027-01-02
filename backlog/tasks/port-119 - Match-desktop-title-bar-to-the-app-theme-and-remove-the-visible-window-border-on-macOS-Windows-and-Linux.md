---
id: PORT-119
title: >-
  Match desktop title bar to the app theme and remove the visible window border
  on macOS, Windows and Linux
status: In Progress
assignee: []
created_date: '2027-01-02T12:03:57Z'
updated_date: '2027-01-02T12:46:05Z'
field_updated_at:
  status: '2027-01-02T12:08:49.115Z'
  content: '2027-01-02T12:46:05.026Z'
labels: []
dependencies: []
type: enhancement
ordinal: 119000
workflow_history:
  - at: '2027-01-02T12:03:57Z'
    status: To Do
  - at: '2027-01-02T12:08:49Z'
    from: To Do
    status: In Progress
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Connected the existing themed header to Tauri for the main UI origin. macOS uses an overlay with native traffic lights. Linux and Windows use the existing custom controls. Release binaries compiled for arm64 macOS and x64 Windows/Linux. Windows linker warned about missing CRT debug symbols. App typecheck, 10 host tests and 4 browser tests passed. Verified the macOS archive checksum, app signature and packaged JS marker. Still need real window screenshots, edge resize, drag, fullscreen and theme switching on all three platforms before closing.

Build 30 screenshot showed macOS traffic lights above the sidebar buttons. Reproduced via AppKit using the Tao 0.37.2 frame calculation. At 985pt and 1280pt widths, changing the vertical inset from 14 to 21 moved the center from 12pt to 19pt below the window top, within half a point of the sidebar icons. Still check the running window, fullscreen transitions and other platforms.
<!-- SECTION:NOTES:END -->
