---
title: Checkout and customer account use the Dev MCP polaris extension api names
author: Hasham
date: 2026-12-14
branch: polish/ext-surface
id: l-02dea61b
scope: repo
status: active
src: agent
touches:
  - GLOSSARY.md
  - README.md
  - app/(site)/setup/page.test.tsx
  - app/(site)/setup/page.tsx
  - app/gallery/(chrome)/page.tsx
  - app/gallery/_pos/pos-template-page.tsx
  - docs/polish-setup.md
  - lib/polish/check-design-text.test.ts
  - lib/polish/check-design-text.ts
  - lib/polish/get-rules-surface.test.ts
---

## Decided
- The Shopify Dev MCP `api` for checkout is `polaris-checkout-extensions`, and for customer accounts it is `polaris-customer-account-extensions`. Both take version `2026-10`, which that package marks as the latest stable. POS stays `pos-ui`.
- Capabilities and access scopes belong on checkout and customer account template details only. A POS template keeps `minimumPosVersion` and does not grow an empty capabilities list, so its answer stays byte for byte the same.

## Tried and ruled out
- Shorter names such as `checkout-ui` or `customer-account-ui`. The published package's API catalog uses the polaris names as the `api` argument of `learn_shopify_api` and `validate`.

## Watch out
- `checkout` is now a real surface. A test for a surface that does not exist has to use a value that is still unknown, such as `storefront`.

## In the code
- The names are the keys of the API catalog in `@shopify/dev-mcp` 1.19.7, `package/dist/index-DzgaBybY.js`, beside `pos-ui`.
- `lib/polish/templates/extension-surface.ts` holds them. `lib/polish/templates/catalogue.ts` keeps `minimumPosVersion` on POS only (`never` on the other two).
