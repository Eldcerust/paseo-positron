---
id: PORT-115
title: Fix iOS Pill Hub search collapsing behind the keyboard
status: To Do
assignee: []
created_date: '2027-01-02T10:42:13Z'
updated_date: '2027-01-02T11:04:28Z'
field_updated_at:
  content: '2027-01-02T11:04:28.402Z'
labels: []
dependencies: []
priority: high
type: bug
ordinal: 115000
workflow_history:
  - at: '2027-01-02T10:42:13Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
17:40 iPhone screenshot bb664b24. Open Tools then focus Search inside the open sheet. Title clips and keyboard hides results. Separate from PORT-110 composer dismissal.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Title, search and results remain usable through focus, typing, dismissal and reopening on iPhone.
- [ ] #2 Rapid typing, deleting, clearing and reopening search with many, one and zero matches must keep the sheet and page stable on both axes. Only the tool strip may scroll to reveal the selected tab.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
User reports repeated clipping up, down, left and right while searching. This occurs after opening. ToolSearch autofocus expands to 148px with 14px input text. ToolStrip remeasures and scrolls to selection as results change. The shell drops keyboard positioning at visualViewport.scale != 1. Check focus zoom, page offsets, sheet bounds and strip scrollLeft on a common clock without recording query contents. These are hypotheses pending a device trace.

Build 29 uses the visible iOS keyboard viewport to bound tool body height and prevents small-field focus zoom. Browser fixture verified resizing from 540 to 460 and back. Check focus pan on an actual iPhone before closing.
<!-- SECTION:NOTES:END -->
