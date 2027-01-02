---
id: PORT-136
title: Publish Linux x64 for Desktop Build 33 and release Mobile Build 34
status: Done
assignee: []
created_date: '2027-01-02T16:57:38Z'
updated_date: '2027-01-02T17:10:40Z'
field_updated_at:
  content: '2027-01-02T17:10:40.875Z'
  status: '2027-01-02T17:10:40.875Z'
labels: []
dependencies: []
ordinal: 136000
workflow_history:
  - at: '2027-01-02T16:57:38Z'
    status: In Progress
  - at: '2027-01-02T17:02:13Z'
    checked: {ac: [1]}
  - at: '2027-01-02T17:10:40Z'
    from: In Progress
    status: Done
    checked: {ac: [2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Package the Linux x64 desktop and CLI from ac69d2df6. Publish on the existing Apple Silicon prerelease. Then rebuild iOS and Android with the chat recovery fix, preserve upgrade identities and verify release downloads.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Run packaged Linux x64 checks and verify GitHub assets
- [x] #2 Verify both iOS variants and the signed Android ARM64 upgrade
- [x] #3 Publish separate mobile prerelease and compare downloaded asset digests
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Published x86-64 Linux CLI and desktop on positron-desktop-build33 from ac69d2df6. Recompiled the CLI in linux/amd64 Docker with Linux dependencies verified against the lockfile and cross-compiled the Rust shell for x86_64-unknown-linux-gnu. Both final archives passed six Rust checks. Verified version, launcher registration, UI host and an isolated daemon with two plugin fixtures sharing a process and a third running separately. No graphical Linux session. All eight remote sizes and digests matched. 7cf43b0ce5cff60697ff7f5179f8b65b31f256624e71a214b82603cea217ce19  paseo-positron-0.23.3-linux-x64-aot.tar.gz
958e3856fd659906185c78cc7b136b9826781392f863289141e9976432692a91  paseo-positron-cli-0.23.3-linux-x64-aot.tar.gz

Published https://github.com/Eldcerust/paseo-positron/releases/tag/positron-mobile-build34 from 154ba98ea. Both iOS ARM64 variants passed archive, framework path and UUID checks (8250B19E-8C3E-3048-8DF3-9D8ADD30C7DC). Version 0.1.15 build 34. The Android ARM64 APK passed v2/v3 signature checks with the Build 33 certificate. An isolated Android 14 emulator upgraded 1025 to 1026 without changing the original installation time. Both upgrade and fresh install passed six Rust WebView probes and four clipboard routes. An iPhone 17 simulator on iOS 27.3 reached the welcome screen on initial launch and relaunch from the same web export. The IPAs need signing. Physical devices, iOS upgrades, the Runs widget and a paired host chat were not verified. Existing Swift pointer and coercion warnings and Java source level warnings remain.

63 focused app tests, five cache tests, type checking and Chromium interaction checks passed. The browser test used the available Chromium headless shell 1223 after the default 1208 executable was missing. All four mobile asset sizes, SHA-256 values and public URLs verified. Latest remains positron-0.23.3-preview.2. 36bbc536a795d1aca1e89f17b461dab75b17f3c5045134ebc0695db0f3a9b078  paseo-positron-ios-arm64-0.1.15-build34-no-widget.ipa
eb304c1a389b7292b8e4b2a60283afcd585bbb490ca190b9db52af8415ab77ac  paseo-positron-ios-arm64-0.1.15-build34.ipa
66a75707dfea282b3e35d43e1e7363354433ebc3e82d47036ab3efefef2bdd6e  paseo-positron-android-arm64-0.1.15-build34.apk
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Published Linux x64 desktop and CLI on Desktop Build 33 and both iOS variants and Android ARM64 on Mobile Build 34. Verified all twelve release assets.
<!-- SECTION:FINAL_SUMMARY:END -->
