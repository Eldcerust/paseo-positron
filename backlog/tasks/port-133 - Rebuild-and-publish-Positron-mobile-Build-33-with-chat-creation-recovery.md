---
id: PORT-133
title: Rebuild and publish Positron mobile Build 33 with chat creation recovery
status: Done
assignee: []
created_date: '2027-01-02T15:24:11Z'
updated_date: '2027-01-02T15:36:32Z'
field_updated_at:
  content: '2027-01-02T15:36:32.234Z'
  status: '2027-01-02T15:36:32.234Z'
labels: []
dependencies: []
ordinal: 133000
workflow_history:
  - at: '2027-01-02T15:24:11Z'
    status: In Progress
  - at: '2027-01-02T15:28:19Z'
    checked: {ac: [1]}
  - at: '2027-01-02T15:34:27Z'
    checked: {ac: [2]}
  - at: '2027-01-02T15:36:32Z'
    from: In Progress
    status: Done
    checked: {ac: [3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rebuild Android and iOS from 59df8fc18 and the new release metadata. Preserve Android upgrade identity and the existing default release.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Exercise workspace chat recovery and mobile draft handoff tests
- [x] #2 Build both ARM64 platforms from the same web export and verify the archives and Android upgrade
- [x] #3 Publish a new tagged prerelease and verify all GitHub asset hashes
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Pulled 59df8fc180faa0cfe5cbf65908601299404b2725 on main and committed the new build numbers in a5d76281bed84cea3b1894972110381b4fc30f03. The five focused client and app files passed 75 tests. The app typecheck, five mobile cache tests and Chromium interaction simulations passed. Early catalog and browser runs overlapped dependency builds. Both passed unchanged once dependencies and the Vite cache settled. Confirmed the same fresh web export for the Android, device iOS and simulator builds, including receipt recovery and the Rust loader.

Both ARM64 executables changed from Build 32. The two Build 33 IPAs have the same app executable, UUID F917663F-2A4B-3BB2-9918-81F80E2960B2. The release verifier and v2/v3 signature checks passed. Android 1025 retained the Build 32 certificate and install timestamp. Both Android 14 ARM64 emulator scenarios passed six Rust probes and four clipboard routes inside the app. The existing swift-rs pointer and Tauri Swift coercion warnings remain. Archive checksums follow.

fa14852738d3e01cbe812e923927a1aa845aeadb9534b43062ead6b4695935d1  paseo-positron-ios-arm64-0.1.15-build33-no-widget.ipa
d432b1615ffe038b47fb772772cf195773e4e0a181ae2d57d85ecd2f2c56eb7e  paseo-positron-ios-arm64-0.1.15-build33.ipa
bdab260186b5540a5929c7f41dce59e1cade69235f64510032ac4b22a895a335  paseo-positron-android-arm64-0.1.15-build33.apk

Published https://github.com/Eldcerust/paseo-positron/releases/tag/positron-mobile-build33 at a5d76281b. Verified all four GitHub asset sizes and digests before and after publication. The default release remains positron-0.23.3-preview.2. The iOS 27.3 simulator showed a blank first launch at 14 seconds and the welcome screen by 26 seconds. A relaunch reached the welcome screen by five seconds. Physical devices, signed iOS upgrades, the widget and paired-host chat sessions remain unverified.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Published fresh iOS 33 IPAs with and without the Runs widget and Android ARM64 1025. Mobile creation regression tests and packaging checks passed.
<!-- SECTION:FINAL_SUMMARY:END -->
