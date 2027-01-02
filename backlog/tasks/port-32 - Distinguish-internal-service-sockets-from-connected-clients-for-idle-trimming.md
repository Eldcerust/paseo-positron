---
id: PORT-32
title: Distinguish internal service sockets from connected clients for idle trimming
status: Done
assignee: []
created_date: '2027-01-01T18:57:26Z'
updated_date: '2027-01-01T18:58:17Z'
field_updated_at:
  status: '2027-01-01T18:58:17.436Z'
  content: '2027-01-01T18:58:17.436Z'
labels: []
dependencies: []
ordinal: 32000
workflow_history:
  - at: '2027-01-01T18:57:26Z'
    status: In Progress
  - at: '2027-01-01T18:58:17Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Verify startup reclaim with built-in services and skip it for live clients
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Compiled daemon inspection showed 23 service sockets with no client attached. The one-shot trim now ignores only these service registrations. Pending and live clients still block it. Bun and Node both passed the socket classification regression. A compiled run reached 151.3 MiB after 15 seconds with a 3.43 ms health response. The third second used 93 ms CPU, including cleanup. The earlier control with the same provider command override reached 167.7 MiB.
<!-- SECTION:FINAL_SUMMARY:END -->
