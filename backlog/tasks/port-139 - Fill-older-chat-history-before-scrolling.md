---
id: PORT-139
title: Fill older chat history before scrolling
status: Done
assignee: []
created_date: '2027-01-02T18:55:30Z'
updated_date: '2027-01-02T19:09:59Z'
labels: [chat, desktop, mobile, performance, release]
dependencies: []
ordinal: 139000
workflow_history:
  - at: '2027-01-02T18:55:30Z'
    status: In Progress
  - at: '2027-01-02T19:09:59Z'
    from: In Progress
    status: Done
    checked: {ac: [3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Older messages can leave a gap above the latest reply until the reader scrolls upward. Show available history while host sync is pending and prepare nearby cached messages before the first upward scroll.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Fill from cached messages on compact and wide layouts without waiting for sync or a wheel event.
- [x] #2 Prepare nearby local history when cards shrink. Keep the latest reply anchored and wait for sync before fetching remote history.
- [x] #3 Verify packages for desktop, CLI, Android and both iOS variants and publish separate candidates.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
A short reply with 20 earlier cached rows made zero local reveal requests while sync was pending. The web viewport now treats the next local page separately from a host fetch. While following the latest reply it asks for up to one additional screen of cached history, in whole pages. Remote pagination keeps its existing readiness and size limits.

91 targeted app tests passed. Ten selected browser checks also passed in WebKit, including short replies during sync, nearby cached rows after a card shrinks, remote loading after sync and virtual history coverage. Type checking, lint, formatting, mobile interaction checks and five cache tests passed.

Published [Desktop 36](https://github.com/Eldcerust/paseo-positron/releases/tag/positron-desktop-build36) and [Mobile 37](https://github.com/Eldcerust/paseo-positron/releases/tag/positron-mobile-build37) from 68292b49835edcbfee6c657e432116f0dcd78e25. All 16 files matched their GitHub sizes and SHA-256 digests before and after publication. All 16 downloads matched the local files. The default download remains positron-0.23.3-preview.2.

All six desktop and CLI archives contain the same 167 web files and reuse Desktop 35 runtimes. The macOS signature and version checks passed. The iOS packages passed verification with UUID 3FB2B915-C922-30F5-BA11-2CFDCF24BF89. Both require signing. Android ARM64 version code 1029 retained the previous certificate and installation time when upgraded from 1028. The Android 14 emulator passed startup, clipboard and Rust checks after upgrade and clean installation. An initial run was obstructed by an emulator System UI alert. The emulator then lost its package registration on restart. A sequential rerun with a fresh baseline verified the upgrade and clean installation, and the installed app reached the welcome screen after an Android reboot.

Keep these as candidates pending physical-device, signed iOS upgrade, widget and paired-host tests. Native Windows and Linux graphical sessions and sustained 60 FPS remain unverified.
<!-- SECTION:NOTES:END -->
