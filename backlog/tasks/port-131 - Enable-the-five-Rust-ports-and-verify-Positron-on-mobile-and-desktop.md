---
id: PORT-131
title: Enable the five Rust ports and verify Positron on mobile and desktop
status: Done
assignee: []
created_date: '2027-01-02T14:09:46Z'
updated_date: '2027-01-02T14:24:28Z'
field_updated_at:
  status: '2027-01-02T14:24:28.785Z'
  content: '2027-01-02T14:24:28.785Z'
labels:
  - rust
  - performance
dependencies: []
priority: high
ordinal: 131000
workflow_history:
  - at: '2027-01-02T14:09:46Z'
    status: In Progress
  - at: '2027-01-02T14:24:28Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4, 5, 6]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Follow up PORT-126 through PORT-130. Ship the shared Wasm payload by default, keep TypeScript for unsupported runtimes, and verify the native shell and Rust bridge separately.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Android ARM64 build and WebView checks
- [x] #2 iOS ARM64 build and simulator checks
- [x] #3 Windows x64 cross-build and executable checks under Wine
- [x] #4 Linux x64 cross-build and runtime checks in an amd64 container
- [x] #5 Apple Silicon build and local runtime checks
- [x] #6 Compare the default loader against the TypeScript fallback.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
See rust/positron/PLATFORMS.md and dist/port131/checks. Android WebView 113 initially rejected synchronous Wasm. Async browser startup fixed it. All six functions passed on the installed Android emulator WebView, iOS simulator Safari, Windows x64 Wine, Linux amd64 Docker and native macOS arm64. Windows used standalone Bun with disk resolution for node-pty. Native Windows AOT, desktop GUIs, physical device testing and release signing remain outside this verification.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Enabled PORT-126 through PORT-130 with TS fallback. Six local archives passed SHA-256 checks. Bun and Node matched 6107 cases each. Three Cargo tests and 247 Vitest cases passed, four skipped. Measured memory and rollback instructions are in rust/positron/README.md.
<!-- SECTION:FINAL_SUMMARY:END -->
