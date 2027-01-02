---
id: PORT-137
title: Reduce workspace and chat scroll work and release all platforms
status: Done
assignee: []
created_date: '2027-01-02T17:19:35Z'
updated_date: '2027-01-02T17:32:15Z'
labels: [desktop, mobile, performance, release]
dependencies: []
ordinal: 137000
workflow_history:
  - at: '2027-01-02T17:19:35Z'
    status: In Progress
  - at: '2027-01-02T17:32:15Z'
    from: In Progress
    status: Done
    checked: {ac: [2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reduce repeated layout work while scrolling the sidebar and chat. Build Desktop 34 and Mobile 35 from the same source and publish separate prereleases.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Check scrolling with 3 folders of 2 workspaces and 30 folders of 20 in compact and wide layouts.
- [x] #2 Verify packaged macOS, Windows and Linux archives.
- [x] #3 Verify both iOS variants and Android signature continuity.
- [x] #4 Publish versioned candidates and verify all asset digests.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
107 targeted tests, app type checking, lint and formatting passed. In a synthetic 300px viewport over 120 frames, nested cell geometry reads fell from 1190 to 20 at 1px per frame for 3 × 2 and 7729 to 2884 at 12px per frame for 30 × 20. The iOS simulator and macOS WKWebView both recorded a frame over 20ms on the larger case. Sustained 60 FPS on physical devices remains unverified.

Published [Desktop 34](https://github.com/Eldcerust/paseo-positron/releases/tag/positron-desktop-build34) and [Mobile 35](https://github.com/Eldcerust/paseo-positron/releases/tag/positron-mobile-build35) from 1793b77ec3d0af8091c4198c790fbb881d01d576. All 16 GitHub asset sizes and SHA-256 digests matched before and after publication. All 16 public URLs returned 200. Latest stayed at positron-0.23.3-preview.2.

All six desktop and CLI archives contained identical web assets. macOS ARM64 passed deep ad hoc signature verification, daemon and terminal retention checks. Linux x64 passed under Docker and Windows x64 under Wine. Both ran the packaged UI host and six Rust probes. Wine initialization logged a Rosetta assertion. The version and Rust checks passed again with an initialized prefix. The Windows standalone build is unsigned. Native Windows and Linux graphical sessions remain untested.

Both iOS variants passed archive verification with UUID 2EF859A1-1CA3-3E12-8019-9B68BDCF9F4D. Both require signing. An early simulator capture was blank. Relaunch and a repeat clean installation reached the welcome screen on iOS 27.3. The Android ARM64 APK passed v2/v3 signature checks with the previous certificate. Android 14 upgraded version code 1026 to 1027 without changing the install time. Upgrade and fresh install passed Rust and clipboard checks. All mobile archives contained the new web bundle. 63 release tests, five cache tests and the browser interaction checks passed.

Hold default promotion pending physical devices, signed iOS upgrade, Runs widget and paired-host plugin tests.
<!-- SECTION:NOTES:END -->
