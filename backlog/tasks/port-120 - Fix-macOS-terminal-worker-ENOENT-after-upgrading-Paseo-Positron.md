---
id: PORT-120
title: Fix macOS terminal worker ENOENT after upgrading Paseo Positron
status: To Do
assignee: []
created_date: '2027-01-02T12:04:12Z'
labels: []
dependencies: []
priority: high
type: bug
ordinal: 120000
workflow_history:
  - at: '2027-01-02T12:04:12Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Open Terminal after replacing the older macOS app with Build 29 while keeping the workspace daemon running. Screenshot 78c4a8b4 shows Terminal failed to start and a Retry button. Error reads Terminal worker failed to start: ENOENT: no such file or directory, posix_spawn '/Applications/Paseo Positron.app/Contents/Resources/runtime/paseo-bun'. Build 29 ships paseo-positron-cli. The retained daemon was launched from the previous path. Investigate stale executable resolution across upgrades and PORT-112.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Reproduce the upgrade with the prior daemon running. Verify opening a terminal and retrying both start a working shell from the current runtime.
- [ ] #2 Verify terminal input, output and clean shutdown after both an upgrade and a fresh launch. Check that existing sessions are preserved.
- [ ] #3 Add regression coverage for a renamed or removed runtime executable and record the packaged macOS test result.
<!-- AC:END -->
