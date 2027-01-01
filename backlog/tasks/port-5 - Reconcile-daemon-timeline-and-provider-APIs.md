---
id: PORT-5
title: Reconcile daemon, timeline and provider APIs
status: Done
assignee: []
created_date: '2027-01-01T16:16:37Z'
labels:
  - server
dependencies: []
references:
  - packages/server/src/server/daemon-worker-main.ts
modified_files:
  - plugins/native-registry.ts
ordinal: 5000
workflow_history:
  - at: '2027-01-01T16:16:37Z'
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Adopt upstream Grok provider, timeline delivery, compile-cache entry points and archive queries while retaining bundled providers.
<!-- SECTION:DESCRIPTION:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Server and plugin builds passed. Server and builtin plugin typechecks passed. Agent storage query tests passed 12 cases and notice deduplication passed 2.
<!-- SECTION:FINAL_SUMMARY:END -->
