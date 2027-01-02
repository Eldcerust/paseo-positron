---
id: PORT-132
title: Publish Positron Build 32 Rust candidates for desktop and mobile
status: Done
assignee: []
created_date: '2027-01-02T14:38:10Z'
updated_date: '2027-01-02T14:43:37Z'
field_updated_at:
  content: '2027-01-02T14:43:37.432Z'
  status: '2027-01-02T14:43:37.432Z'
labels: []
dependencies: []
ordinal: 132000
workflow_history:
  - at: '2027-01-02T14:38:11Z'
    status: In Progress
  - at: '2027-01-02T14:42:35Z'
    checked: {ac: [2]}
  - at: '2027-01-02T14:43:04Z'
    checked: {ac: [1]}
  - at: '2027-01-02T14:43:37Z'
    from: In Progress
    status: Done
    checked: {ac: [3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Release PORT-131 on GitHub. Preserve the Android signing certificate, increment mobile build numbers and retain the previous default release.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Verify installation and update from mobile Build 29 on an ARM64 emulator
- [x] #2 Verify both iOS packages with build number 32 and the Android release APK
- [x] #3 Verify GitHub asset digests for both prereleases and keep the previous default
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Desktop Build 32 published at https://github.com/Eldcerust/paseo-positron/releases/tag/positron-desktop-build32 from f926c32ea. GitHub verified all six asset hashes and the previous default stayed in place. The mobile archive verifier passed both iOS 32 variants with UUID 38AA9D69-C069-34F8-968A-4CB4A960486F. Android 1024 uses the Build 29 release certificate with v2 and v3 signatures. Mobile hashes follow.

e6a97b09d1d993459369bc02b32f90f94ae7be011c73e1c6c189b288c6faab7c  paseo-positron-ios-arm64-0.1.15-build32-no-widget.ipa
8228afd5974a3991e3783404d79b607868c546625aa1a1f30f6b787e9f66cae4  paseo-positron-ios-arm64-0.1.15-build32.ipa
b849d0d498e54e13bed0a6f7a8cca293dca8847942689a42b41a4588e4ef5e2d  paseo-positron-android-arm64-0.1.15-build32.apk

An isolated Android 14 ARM64 emulator upgraded Build 29 to 32 in place and preserved the install timestamp. The upgrade and fresh install passed all six WebView Rust checks and all four clipboard routes. The three focused app files passed 63 tests. Five cache tests and the Chromium interaction simulations passed. No production promotion. Physical devices, signed iOS upgrades, live paired-host chat and plugin migration, and native desktop GUI sessions remain unverified.

Mobile Build 32 published at https://github.com/Eldcerust/paseo-positron/releases/tag/positron-mobile-build32 from 62af99913. All ten published asset digests and sizes matched the local files before and after publication. GitHub latest remained positron-0.23.3-preview.2.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Published separate desktop and mobile prereleases. Android installation and upgrade passed on the emulator. Both iOS variants require signing. See the release notes for remaining hardware checks.
<!-- SECTION:FINAL_SUMMARY:END -->
