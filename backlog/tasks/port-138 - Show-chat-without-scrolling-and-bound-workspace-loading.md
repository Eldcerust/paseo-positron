---
id: PORT-138
title: Show chat without scrolling and bound workspace loading
status: In Progress
assignee: []
created_date: '2027-01-02T18:26:00Z'
labels: [desktop, mobile, chat, performance, release]
dependencies: []
ordinal: 138000
workflow_history:
  - at: '2027-01-02T18:26:00Z'
    status: In Progress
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
- [ ] #4 Verify all desktop and mobile packages and publish separate prereleases with matching digests.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
A browser regression reproduced the missing message with a delivered row at zero opacity during sync. Reveal available rows independently of pagination. A tall plugin history starts with a small mounted tail and prepares up to three adjacent virtual cards after first paint. A jump to the top can land above all measured rows. Avoid anchoring that jump to an offscreen card.
<!-- SECTION:NOTES:END -->
