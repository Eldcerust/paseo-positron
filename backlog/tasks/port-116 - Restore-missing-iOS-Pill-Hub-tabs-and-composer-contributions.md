---
id: PORT-116
title: Restore missing iOS Pill Hub tabs and composer contributions
status: To Do
assignee: []
created_date: '2027-01-02T10:42:14Z'
updated_date: '2027-01-02T10:49:58Z'
field_updated_at:
  content: '2027-01-02T10:49:58.404Z'
labels: []
dependencies: []
priority: high
type: bug
ordinal: 116000
workflow_history:
  - at: '2027-01-02T10:42:14Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
17:41 screenshot 52e89f27 shows just Links and Run with search closed. Earlier original had additional tabs including Export. Check Standard, Outline and Progress separately, including PORT-114.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Trace each host plugin through approval, load, registration and visibility without logging content. Compare original eligible tabs on the same host and chat without changing consent.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Build 27 mobile-shell/src-tauri/src/cache.rs embeds Pill Hub, Shell Yeah and Workspace Links only. The installed paseo-exporter-fork index.client.tsx uses registerComposerPill for Export. Hub merges default to true unless overridden. Check host delivery, approval, initialization and merge settings per plugin. The synthetic Android test only verified Run. No physical iOS registration trace yet.

Maintainer requirement supersedes the Build 27 packaging approach. Only the workspace host supplies plugin clients. Removed native cache seeds and added cold, cross-host and removal tests. Build 27 candidates did not limit the advertised catalog. Missing contributions still need device evidence.

Build 28 candidate, iOS UUID 6FAB4C74-4404-3A94-8260-B83AAE384AF8 and Android 1022. Both archives passed the native wrapper guard and a scan for all three Build 27 clients. Android signer matches Build 27. Passed 5 native cache, 8 negotiation, 9 store, 61 catalog and approval, and 4 browser storage tests using installed Chromium. Physical host tab parity and PORT-115 search clipping remain unverified.
<!-- SECTION:NOTES:END -->
