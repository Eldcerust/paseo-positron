---
id: PORT-118
title: Fix desktop Pill Hub Run panel clipping on the right
status: To Do
assignee: []
created_date: '2027-01-02T10:57:16Z'
updated_date: '2027-01-02T11:04:33Z'
field_updated_at:
  content: '2027-01-02T11:04:33.529Z'
labels: []
dependencies: []
priority: high
type: bug
ordinal: 118000
workflow_history:
  - at: '2027-01-02T10:57:16Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Desktop screenshot 7be2cadc at 533 by 476 shows a fully visible Tools tab strip but the command input, Run button, three switches and explanatory text extend beyond the right content boundary. Open Tools, select Run and narrow the window. Separate from iOS search and keyboard overlap in PORT-115.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 At the reported viewport and wider sizes, the command field, Run button and all three switches are fully visible and reachable. Help text wraps within the panel.
- [ ] #2 Measure content and container bounds after resize and tab changes. Verify light and dark themes without executing commands or changing stored automation settings.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Compared getpaseo/paseo a0566afb0 menu, popover and registry using the Positron web adapters. The same host clients requested 420px in a 392px container. Scoped the width limit to Pill Hub and verified that all switch ancestors fit in the Chromium desktop fixture with Export, Links and Run. Check desktop package on macOS before closing.
<!-- SECTION:NOTES:END -->
