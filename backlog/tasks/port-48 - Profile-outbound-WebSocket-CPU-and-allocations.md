---
id: PORT-48
title: Profile outbound WebSocket CPU and allocations
status: Done
assignee: []
created_date: '2027-01-02T06:07:32Z'
updated_date: '2027-01-02T06:08:37Z'
field_updated_at:
  status: '2027-01-02T06:08:37.940Z'
  content: '2027-01-02T06:08:37.940Z'
labels: []
dependencies: []
ordinal: 48000
workflow_history:
  - at: '2027-01-02T06:07:32Z'
    status: To Do
  - at: '2027-01-02T06:08:37Z'
    from: To Do
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bun 1.5.0 benchmark-daemon-ws.mjs --profile, three fresh processes, three measured rounds each. Median CPU 46353 us agent, 7117 us terminal. Gross allocations 53677216 / 29266064 bytes. Legacy socket buffer getters sampled twice per capacity check. Benchmark includes a monitoring read each frame. Synchronous producer burst only.
<!-- SECTION:FINAL_SUMMARY:END -->
