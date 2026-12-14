---
title: "Do not call buyerJourney.intercept, even if block_progress is set"
author: Hasham
date: 2026-12-14
branch: polish/ext-rules
id: l-f8dc999d
scope: repo
status: active
src: agent
touches:
  - app/(site)/setup/page.tsx
  - docs/polish-setup.md
  - lib/polish/check-design-text.test.ts
  - lib/polish/check-design-text.ts
  - lib/polish/check-pos/check-no-css.ts
  - lib/polish/check-pos/check-old-react-style.ts
  - lib/polish/check-pos/scan-jsx-tags.ts
  - lib/polish/read-setup-guide.test.ts
  - lib/polish/read-setup-guide.ts
  - tests/mcp/surface.test.ts
---

## Decided
- EXT-BLK-02 flags any call to buyerJourney.intercept or useBuyerJourneyIntercept. The fix is a cart and checkout validation function.
- The research candidate that said "if you still call intercept, set block_progress" is not a rule. The method is deprecated, so declaring the capability does not make the call allowed.

## Tried and ruled out
- Implementing the research lint, which passed a deprecated call when shopify.extension.toml set block_progress. The phase three spec replaces that candidate.

## In the code
- The rule is EXT-BLK-02 in the extension targets file. The check is checkIntercept in the extension checks.
