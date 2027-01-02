---
id: PORT-25
title: Compare CPU cost and tail latency for Express and Elysia
status: Done
assignee: []
created_date: '2027-01-01T18:46:29Z'
updated_date: '2027-01-01T18:48:32Z'
field_updated_at:
  status: '2027-01-01T18:48:32.108Z'
  content: '2027-01-01T18:48:32.108Z'
labels: []
dependencies: []
ordinal: 25000
workflow_history:
  - at: '2027-01-01T18:46:29Z'
    status: In Progress
  - at: '2027-01-01T18:48:32Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Use identical daemon fixtures and a separate load generator, measure server CPU and latency for health, status and mixed traffic
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Four alternating fresh runs per variant, 8 concurrent requests, 4000 warmup then 16000 per workload. A separate Bun process validated every reply. Avoiding proxy chain and trust parsing without forwarded headers reduced CPU per health request from 35.86 to 30.34 us and mixed from 34.28 to 33.34 us against unoptimized Elysia. Direct comparison with Express, median CPU us per request Express vs optimized Elysia was 31.35 vs 32.80 health, 58.45 vs 56.53 status, 33.70 vs 33.26 mixed. Mixed throughput was 28781 vs 28635 requests/s with p95 of 0.443 vs 0.446 ms. Mixed includes missing-token errors. No clear overall framework advantage. Preserve the migration for framework consistency. Proxy reload regression passed under Bun and Node.
<!-- SECTION:FINAL_SUMMARY:END -->
