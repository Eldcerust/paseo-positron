---
id: PORT-138
title: Show chat without scrolling and bound workspace loading
status: Done
assignee: []
created_date: '2027-01-02T18:26:00Z'
updated_date: '2027-01-02T18:51:08Z'
labels: [desktop, mobile, chat, performance, release]
dependencies: []
ordinal: 138000
workflow_history:
  - at: '2027-01-02T18:26:00Z'
    status: In Progress
  - at: '2027-01-02T18:51:08Z'
    from: In Progress
    status: Done
    checked: {ac: [4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Keep the latest messages visible on open and during history sync. Limit simultaneous plugin mounts when opening a workspace, reduce sidebar work on direction changes and offer an experimental Linux compositing option. Publish Desktop 35 and Mobile 36 from one commit.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Open chat and receive messages during sync on compact and wide layouts without scrolling.
- [x] #2 Render nearby plugin history after first paint and keep a jump to the oldest message in place.
- [x] #3 Check both workspace sizes and the Linux launcher.
- [x] #4 Verify all desktop and mobile packages and publish separate prereleases with matching digests.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
A browser regression reproduced the missing message with a delivered row at zero opacity during sync. Reveal available rows independently of pagination. A tall plugin history starts with a small mounted tail and prepares up to three adjacent virtual cards after first paint. A jump to the top can land above all measured rows. Avoid anchoring that jump to an offscreen card.

[Desktop 35](https://github.com/Eldcerust/paseo-positron/releases/tag/positron-desktop-build35) and [Mobile 36](https://github.com/Eldcerust/paseo-positron/releases/tag/positron-mobile-build36) use f0809ea97abb832fbfdc58136d44a027c8ef7925. All 16 uploaded sizes and SHA-256 digests matched the local files. All public asset URLs returned HTTP 200. The default download remains positron-0.23.3-preview.2.

223 targeted app tests passed, including both sidebar sizes in wide and compact layouts. One web-only case was skipped on the other host. Type checking, lint, formatting, five cache tests, the Linux launcher test and browser interaction checks passed.

The six desktop and CLI archives contain the same 167 web files. They reuse verified Desktop 34 runtimes from 1793b77ec3d0af8091c4198c790fbb881d01d576 and include a new Linux shell in the desktop package. macOS passed ad hoc signature verification. The Linux and Windows binaries passed version checks under Docker and Wine respectively. The Mac Wine installation lacked a required DLL, so the Windows checks used Wine 11.23 in Docker. All three environments passed the six Rust probes.

Both iOS archives passed verification with build 36 and UUID 5E43FF5E-CAC3-35E5-B2EF-EFC32B91E6B6. Both require signing. Android version code 1028 passed v2 and v3 signature verification with the Build 35 certificate. All mobile packages contain the rebuilt web entry point.

On the Android 14 test emulator the upgrade from 1027 retained the install time. The first clipboard test ran at 320px wide with a hardcoded x coordinate of 410. At 1080 × 1920 the same test passed all four clipboard paths and the Rust checks on upgrade and on a clean install. A System UI timeout during emulator setup cleared after reboot. On the iOS 27.3 simulator, the first capture showed a blank view and relaunch reached the welcome screen.
A repeat clean install on the same simulator reached the welcome screen on first launch. The simulator used a separate build without the widget.

All 16 public files were downloaded and verified against local SHA-256 hashes. Hold promotion pending signed iOS upgrade, widget checks, physical devices and paired-host plugin workflows. Native Linux and Windows graphical sessions and sustained 60 FPS remain unverified.
<!-- SECTION:NOTES:END -->
