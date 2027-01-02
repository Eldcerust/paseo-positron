---
id: PORT-16
title: Benchmark native Bun WebSockets against ws
status: Done
assignee: []
created_date: '2027-01-01T16:56:12Z'
updated_date: '2027-01-01T17:17:19Z'
field_updated_at:
  status: '2027-01-01T17:17:19.949Z'
  content: '2027-01-01T17:17:19.949Z'
labels: []
dependencies: []
ordinal: 16000
workflow_history:
  - at: '2027-01-01T16:56:12Z'
    status: To Do
  - at: '2027-01-01T17:12:42Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T17:17:19Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compare first event latency, terminal throughput and reconnects on isolated daemons
- [x] #2 Verify owner IPC, relay, origin checks and backpressure before changing the socket implementation
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bun 1.5.0 supplies its own ws implementation. Three fresh runs of packages/server/scripts/benchmark-daemon-ws.mjs with ten paired samples each gave median ws vs direct Bun.serve times of 0.851 vs 0.796 ms to server_info and 1.144 vs 1.103 ms to reconnect. An 8 MiB ordered terminal replay measured 1191 vs 1187 MiB/s. Both listeners used the same isolated session host. Direct Bun was a benchmark-only loopback prototype without full subprotocol negotiation. Keep the existing listener given similar throughput. Existing Bun tests passed for origin (8), relay reconnect (33), encrypted relay (6), physical socket backpressure (8) and bootstrap auth including owner IPC (18).
<!-- SECTION:FINAL_SUMMARY:END -->
