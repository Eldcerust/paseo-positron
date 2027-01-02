---
id: PORT-47
title: Reproduce and fix iOS 27 launch crash in Paseo Positron
status: In Progress
assignee: []
created_date: '2027-01-02T04:47:01Z'
updated_date: '2027-01-02T10:30:04Z'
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

The supplied iOS 27.0.1 device report identifies Build 17 UUID 96BB035C-B6E4-3268-B0EF-934991A9A75F. DYLD terminated at launch because @rpath/FlareKeep.dylib could not be resolved. This occurred before the UI could run and is separate from the widget trap. Keep the Frameworks runpath in both linker paths. Build 27 no-widget IPA UUID 1FC82BA1-8767-34EC-9D02-A4DE5F39B7D8 passed verify-release.py. Its simulator counterpart launched into chat. Verify the final re-signed IPA includes the library if the signer adds that dependency. Device launch and the widget are still unverified.
<!-- SECTION:NOTES:END -->
