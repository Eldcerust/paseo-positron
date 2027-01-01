---
id: PORT-7
title: Smoke test the packaged Tauri desktop
status: Done
assignee: []
created_date: '2027-01-01T16:16:40Z'
updated_date: '2027-01-01T16:27:51Z'
field_updated_at:
  content: '2027-01-01T16:27:51.851Z'
  status: '2027-01-01T16:27:51.851Z'
labels:
  - desktop
dependencies: []
references:
  - scripts/build-desktop-bun.ts
  - scripts/test-bun.ts
ordinal: 7000
workflow_history:
  - at: '2027-01-01T16:16:40Z'
    status: In Progress
  - at: '2027-01-01T16:20:10Z'
    checked: {ac: [1]}
  - at: '2027-01-01T16:27:51Z'
    from: In Progress
    status: Done
    checked: {ac: [2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A packaged desktop reports the expected version
- [x] #2 The Bun runtime passes isolated smoke tests without touching port 6767
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Release build with Cargo --locked on Apple Silicon reports Paseo Bun Desktop 0.23.3. Waiting for the complete runtime bundle.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The Apple Silicon desktop and embedded CLI report 0.23.3. Both archive checksums and strict macOS ad hoc signature verification passed. bun run test:bun passed using an isolated home and dynamic loopback ports, including Elysia, plugins and PTY survival across daemon restart. The GUI was not exercised interactively.
<!-- SECTION:FINAL_SUMMARY:END -->
