---
id: PORT-112
title: Rename desktop executable and archives to paseo-positron
status: Done
assignee: []
created_date: '2027-01-02T09:01:33Z'
updated_date: '2027-01-02T09:10:03Z'
field_updated_at:
  status: '2027-01-02T09:10:03.665Z'
  content: '2027-01-02T09:10:03.665Z'
labels: []
dependencies: []
ordinal: 110000
workflow_history:
  - at: '2027-01-02T09:01:34Z'
    status: In Progress
  - at: '2027-01-02T09:10:03Z'
    from: In Progress
    status: Done
  - at: '2027-01-02T09:10:31Z'
    from: Done
    status: Draft
  - at: '2027-01-02T09:10:48Z'
    status: Done
---

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Rename desktop to paseo-positron and runtime to paseo-positron-cli, including archive roots, app title, launchers and app ID sh.paseo.positron. Leave daily build and merge automation unchanged. Prior desktop WebView data can remain under the old identity. Keep upstream attribution.

18 focused Bun tests passed. Linux and Windows x64 archives verified for SHA-256, platform and filenames. Linux CLI, PTY, plugin and host smoke tests passed. Windows smoke passed under Wine with Bun directory mismatch diagnostics. macOS deferred.
<!-- SECTION:NOTES:END -->
