---
id: PORT-47
title: Reproduce and fix iOS 27 launch crash in Paseo Positron
status: In Progress
assignee: []
created_date: '2027-01-02T04:47:01Z'
updated_date: '2027-01-02T10:35:23Z'
field_updated_at:
  content: '2027-01-02T04:50:21.729Z'
labels: []
dependencies: []
ordinal: 47000
workflow_history:
  - at: '2027-01-02T04:47:01Z'
    status: In Progress
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Verify failure and corrected app startup in simulator and check device IPA metadata
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
iOS 27.3 simulator using Preview 2 sources reached onboarding. PaseoRuns extension repeatedly trapped during ExtensionKit bootstrap. Explicit scene manifest fixed the missing declaration for SDK 27 but did not stop the widget failure. Build 17 with PASEO_IOS_NO_WIDGET=1 reached onboarding on fresh install and survived three cold relaunches. Device IPA ZIP and metadata checked. Pending device crash report and widget root cause.

The supplied iOS 27.0.1 device report identifies Build 17 UUID 96BB035C-B6E4-3268-B0EF-934991A9A75F. DYLD terminated at launch because @rpath/FlareKeep.dylib could not be resolved. This occurred before the UI could run and is separate from the widget trap. Keep the Frameworks runpath in both linker paths. Build 27 no-widget IPA UUID 61F44877-A299-317C-B548-BAF179660BF6 passed verify-release.py. Its simulator counterpart launched into chat. Verify the final re-signed IPA includes the library if the signer adds that dependency. Device launch and the widget are still unverified.

Final Build 27 SHA-256 values from verify-release.py. The no-widget IPA is 2b8945620e0b2e1be3542ba9e169c5404b0168f1aeba177a8d5d8547e53d35d8. The ARM64 APK (1021) is c4616a99577dbc7e7febbeed411a9cef70294a392e173b6ea91e48076a06f8b5. Android signature verification passed. The Swift build still warns about temporary pointers in swift-rs.
<!-- SECTION:NOTES:END -->
