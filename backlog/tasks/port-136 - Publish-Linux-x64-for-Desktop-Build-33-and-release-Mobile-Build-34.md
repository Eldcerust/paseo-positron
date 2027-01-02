---
id: PORT-136
title: Publish Linux x64 for Desktop Build 33 and release Mobile Build 34
status: In Progress
assignee: []
created_date: '2027-01-02T16:57:38Z'
updated_date: '2027-01-02T17:02:13Z'
field_updated_at:
  content: '2027-01-02T17:02:13.726Z'
labels: []
dependencies: []
ordinal: 136000
workflow_history:
  - at: '2027-01-02T16:57:38Z'
    status: In Progress
  - at: '2027-01-02T17:02:13Z'
    checked: {ac: [1]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Package the Linux x64 desktop and CLI from ac69d2df6. Publish on the existing Apple Silicon prerelease. Then rebuild iOS and Android with the chat recovery fix, preserve upgrade identities and verify release downloads.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Run packaged Linux x64 checks and verify GitHub assets
- [ ] #2 Verify both iOS variants and the signed Android ARM64 upgrade
- [ ] #3 Publish separate mobile prerelease and compare downloaded asset digests
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Published x86-64 Linux CLI and desktop on positron-desktop-build33 from ac69d2df6. Recompiled the CLI in linux/amd64 Docker with Linux dependencies verified against the lockfile and cross-compiled the Rust shell for x86_64-unknown-linux-gnu. Both final archives passed six Rust checks. Verified version, launcher registration, UI host and an isolated daemon with two plugin fixtures sharing a process and a third running separately. No graphical Linux session. All eight remote sizes and digests matched. 7cf43b0ce5cff60697ff7f5179f8b65b31f256624e71a214b82603cea217ce19  paseo-positron-0.23.3-linux-x64-aot.tar.gz
958e3856fd659906185c78cc7b136b9826781392f863289141e9976432692a91  paseo-positron-cli-0.23.3-linux-x64-aot.tar.gz
<!-- SECTION:NOTES:END -->
