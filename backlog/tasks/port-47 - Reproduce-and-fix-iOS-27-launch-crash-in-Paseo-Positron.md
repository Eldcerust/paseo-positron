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

The supplied iOS 27.0.1 device report identifies Build 17 UUID 96BB035C-B6E4-3268-B0EF-934991A9A75F. DYLD terminated at launch because @rpath/FlareKeep.dylib could not be resolved. This occurred before the UI could run and is separate from the widget trap. Keep the Frameworks runpath in both linker paths. Build 27 no-widget IPA UUID D92AF577-C347-3CE4-B586-EE7A55F5F3FC passed verify-release.py. Its simulator counterpart launched into chat. Verify the final re-signed IPA includes the library if the signer adds that dependency. Device launch and the widget are still unverified.

Final Build 27 SHA-256 values from verify-release.py. The no-widget IPA is 92249bb4e97a3f1445bb46e5fa8e25ab2f8f26e196231314f2210c8c00bd831f. The ARM64 APK (1021) is 1ed4702dc59502a13b75e96ce83b2613a579a6a19e3f7b49f450b07ce0384b78. Android signature verification passed. The Swift build still warns about temporary pointers in swift-rs.
<!-- SECTION:NOTES:END -->
