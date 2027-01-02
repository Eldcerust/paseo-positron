---
id: PORT-35
title: Attribute Claude SDK memory to startup or provider discovery
status: Done
assignee: []
created_date: '2027-01-01T19:06:08Z'
updated_date: '2027-01-01T19:06:52Z'
field_updated_at:
  status: '2027-01-01T19:06:52.312Z'
  content: '2027-01-01T19:06:52.312Z'
labels: []
dependencies: []
ordinal: 35000
workflow_history:
  - at: '2027-01-01T19:06:08Z'
    status: In Progress
  - at: '2027-01-01T19:06:52Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Measure before and after provider request with built-ins running and preserve discovery semantics
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Built Bun fresh home, real provider registry. Ready 153 MiB, 12 seconds untouched 127.2 MiB (1533 modules, 2 validator batches, SDK absent), snapshot returned 127.8 SDK absent, 15 seconds later 138.8 (1550 modules, SDK loaded), extra forced shrink 136.6. Delta includes all discovery work. Claude query already dynamically loaded and needed for discovery. No additional shrink timer or discovery changes.
<!-- SECTION:FINAL_SUMMARY:END -->
