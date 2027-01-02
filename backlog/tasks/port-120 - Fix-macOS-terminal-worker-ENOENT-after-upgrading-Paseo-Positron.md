---
id: PORT-120
title: Fix macOS terminal worker ENOENT after upgrading Paseo Positron
status: Done
assignee: []
created_date: '2027-01-02T12:04:12Z'
updated_date: '2027-01-02T12:08:46Z'
field_updated_at:
  status: '2027-01-02T12:08:46.328Z'
  content: '2027-01-02T12:08:46.328Z'
labels: []
dependencies: []
priority: high
type: bug
ordinal: 120000
workflow_history:
  - at: '2027-01-02T12:04:12Z'
    status: To Do
  - at: '2027-01-02T12:08:46Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Open Terminal after replacing the older macOS app with Build 29 while keeping the workspace daemon running. Screenshot 78c4a8b4 shows Terminal failed to start and a Retry button. Error reads Terminal worker failed to start: ENOENT: no such file or directory, posix_spawn '/Applications/Paseo Positron.app/Contents/Resources/runtime/paseo-bun'. Build 29 ships paseo-positron-cli. The retained daemon was launched from the previous path. Investigate stale executable resolution across upgrades and PORT-112.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Reproduce the upgrade with the prior daemon running. Verify opening a terminal and retrying both start a working shell from the current runtime.
- [x] #2 Verify terminal input, output and clean shutdown after both an upgrade and a fresh launch. Check that existing sessions are preserved.
- [x] #3 Add regression coverage for a renamed or removed runtime executable and record the packaged macOS test result.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reproduced ENOENT with a cold worker across a packaged app swap. Restoring the relative runtime link passed retry, existing shell, fresh launch, PTY capture and shutdown tests. Installed app passed strict codesign. Live daemon PID 37876 returned port120-terminal-ok and closed the test shell without a restart.
<!-- SECTION:NOTES:END -->
