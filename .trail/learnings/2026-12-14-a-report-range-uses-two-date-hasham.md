---
title: "A report range uses two date fields, not the date picker"
author: Hasham
date: 2026-12-14
branch: polish/admin-report
id: l-9b60388d
scope: repo
status: active
src: agent
touches:
  - app/gallery/_templates/preview-definitions.test.ts
  - app/gallery/_templates/preview-definitions.ts
  - app/gallery/_templates/preview-renderers.tsx
  - lib/polish/built-registry.ts
  - lib/polish/fill-table/fill-table.test.ts
  - lib/polish/templates/registered-templates.ts
  - public/r/registry.json
  - registry.json
  - tests/fixtures/admin-answers/list-templates.txt
  - tests/mcp/admin-answer-cases.ts
---

## Decided
- A custom range on an admin report is two date fields in registry/extend-shopify/blocks/report-page/report-range-field.tsx, start and end. Apply the pair only when both days are real and the end is on or after the start.
## Tried and ruled out
- s-date-picker with type range on the page. @shopify/polaris-types 2.0.0 allows it, and the value is YYYY-MM-DD--YYYY-MM-DD, but polaris-2.js uses that host as the calendar inside a date field's popover. The host is display contents and draws nothing you can see.
## In the code
- registry/extend-shopify/blocks/report-page/report-range-field.tsx
