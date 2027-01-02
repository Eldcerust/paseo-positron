---
id: PORT-15
title: Migrate daemon HTTP and MCP listeners to Elysia
status: Done
assignee: []
created_date: '2027-01-01T16:51:56Z'
updated_date: '2027-01-01T16:57:02Z'
field_updated_at:
  status: '2027-01-01T16:57:02.842Z'
  content: '2027-01-01T16:57:02.842Z'
labels: []
dependencies: []
ordinal: 15000
workflow_history:
  - at: '2027-01-01T16:51:56Z'
    status: In Progress
  - at: '2027-01-01T16:57:02Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Replace Express routing across public, tunnel and loopback listeners
- [x] #2 Verify routing, streaming, and error handling under Bun and Node
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Bun 1.5.0 loopback GET /api/health microbenchmark with ten concurrent clients, 500 requests each, four rounds per process. Both handlers ended the response with ok. Two processes per variant ran in Express, Elysia, Elysia, Express order. After discarding the first round from each process, Express 4.22.1 ranged from 26,344 to 59,248 requests/s and Elysia 1.4.32 ranged from 25,351 to 44,354. Run-to-run variance prevents a speedup claim. This excludes daemon middleware and agent traffic.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Elysia selects daemon, loopback and MCP tunnel routes. The Node HTTP transport preserves socket identity, owner IPC, ws upgrades and SDK streams. The daemon no longer imports Express. The workspace lock still contains it via @modelcontextprotocol/sdk. Eight focused files passed on Node and Bun, 131 tests on each. Four additional HTTP smoke cases passed on Node. Extra listener checks require the secondary loopback address tracked in PORT-19. Two existing bootstrap complexity lint errors remain.
<!-- SECTION:FINAL_SUMMARY:END -->
