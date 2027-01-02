---
id: PORT-117
title: Restore iOS switch appearance in Pill Hub Run
status: To Do
assignee: []
created_date: '2027-01-02T10:42:15Z'
updated_date: '2027-01-02T11:04:31Z'
field_updated_at:
  content: '2027-01-02T11:04:31.912Z'
labels: []
dependencies: []
priority: medium
type: bug
ordinal: 117000
workflow_history:
  - at: '2027-01-02T10:42:15Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
17:41 screenshot 52e89f27 shows teal thumbs on narrow tracks for Auto-run and both forwarding switches. Original iOS controls have white thumbs and full-height tinted tracks.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Verify on and off appearance, accessibility and touch targets without changing saved automation preferences.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Build 29 styles the original RN Web switch inside iOS Pill Hub, retaining the actual checkbox and callback. Chromium verified white thumb positions on both sides and a 28px track. Verify with VoiceOver and physical iOS.
<!-- SECTION:NOTES:END -->
