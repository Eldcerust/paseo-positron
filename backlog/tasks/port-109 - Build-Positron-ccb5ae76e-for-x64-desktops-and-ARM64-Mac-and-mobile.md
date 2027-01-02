---
id: PORT-109
title: Build Positron ccb5ae76e for x64 desktops and ARM64 Mac and mobile
status: Done
assignee: []
created_date: '2027-01-02T08:45:39Z'
updated_date: '2027-01-02T08:53:18Z'
field_updated_at:
  content: '2027-01-02T08:53:18.820Z'
  status: '2027-01-02T08:53:18.820Z'
labels: []
dependencies: []
ordinal: 109000
workflow_history:
  - at: '2027-01-02T08:45:39Z'
    status: In Progress
  - at: '2027-01-02T08:53:18Z'
    from: In Progress
    status: Done
---

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
macOS deferred by request. Verified Linux desktop version, CLI, Elysia and assets. iOS 24 no-widget verified with LLVM, UUID 4C4C44B2-5555-3144-A1E6-84AC3C21F417, SDK 26.5 versus 27.3 on Build 23. Android 1018 ARM64 v2/v3 local key differs from published Build 23. No in-place upgrade from published APK.

All four SHA256SUMS verified. Windows desktop and CLI versions, Elysia, web assets, daemon and plugin smoke passed under Wine with Bun directory mismatch warnings. iOS needs provisioning and signing. No GUI or physical device tests. Logs in dist/logs.
<!-- SECTION:NOTES:END -->
