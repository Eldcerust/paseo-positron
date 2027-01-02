---
id: PORT-133
title: Rebuild and publish Positron mobile Build 33 with chat creation recovery
status: In Progress
assignee: []
created_date: '2027-01-02T15:24:11Z'
labels: []
dependencies: []
ordinal: 133000
workflow_history:
  - at: '2027-01-02T15:24:11Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rebuild Android and iOS from 59df8fc18 and the new release metadata. Preserve Android upgrade identity and the existing default release.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Exercise workspace chat recovery and mobile draft handoff tests
- [ ] #2 Build both ARM64 platforms from the same web export and verify the archives and Android upgrade
- [ ] #3 Publish a new tagged prerelease and verify all GitHub asset hashes
<!-- AC:END -->
