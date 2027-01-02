---
id: PORT-125
title: Budget Mermaid cache retention by source length
status: Done
assignee: []
created_date: '2027-01-02T13:09:18Z'
updated_date: '2027-01-02T13:21:00Z'
field_updated_at:
  status: '2027-01-02T13:21:00.606Z'
  content: '2027-01-02T13:21:00.606Z'
labels:
  - memory
  - app
dependencies: []
priority: low
ordinal: 125000
workflow_history:
  - at: '2027-01-02T13:09:18Z'
    status: To Do
  - at: '2027-01-02T13:15:18Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T13:21:00Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The 50-entry cache retains source strings in diagram metadata and uses source-based keys. Entry count alone does not bound retained text. Measure reachable source sizes first. If material, cap total source characters and skip oversized entries while allowing rendering.

Code locations from static review

- `packages/app/src/components/markdown/fence/mermaid/use-render-model.ts:13-31 cacheKey and cacheRender`
- `packages/app/src/components/markdown/fence/mermaid/render-model.ts:9-12 RenderedDiagram`
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compare retained heap after closing chats with 50 distinct large valid diagrams and with typical diagrams. Record cache hit rate and skip implementation if savings are negligible.
- [x] #2 Test budget accounting on replacement and eviction, exact source and theme matching, and correct dimensions on cache misses.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Measured 50 valid flowcharts in Chromium, detached the rendering iframe and compared retained JS heap. Typical hit rate stayed 50/50. Large fixture retained 450,524 instead of 4,504,908 bytes with five of fifty direct hits. Cache, reducer and browser tests passed (21). See docs/performance/memory.
<!-- SECTION:NOTES:END -->
