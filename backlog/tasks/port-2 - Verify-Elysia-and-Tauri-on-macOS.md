---
id: PORT-2
title: Verify Elysia and Tauri on macOS
status: Done
assignee: []
created_date: '2027-01-01T16:16:33Z'
labels:
  - desktop
dependencies: []
references:
  - packages/desktop-bun/src/ui-host.test.ts
modified_files:
  - packages/desktop-bun/src-tauri/Cargo.toml
ordinal: 2000
workflow_history:
  - at: '2027-01-01T16:16:33Z'
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Keep the desktop UI host, binary proxy and updater compatible with the refreshed protocol.
<!-- SECTION:DESCRIPTION:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
cargo check --locked passed on Apple Silicon. Bun host tests passed 8 of 8. Updater tests passed 6 with 2 skipped.
<!-- SECTION:FINAL_SUMMARY:END -->
