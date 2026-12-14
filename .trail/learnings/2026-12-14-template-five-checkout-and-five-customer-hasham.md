---
title: "Template five checkout and five customer account screens, and skip the deprecated buyer-journey intercept"
author: Hasham
date: 2026-12-14
branch: research/ext-screens
id: l-9c23ddb1
scope: repo
status: active
src: agent
---

## Decided
- First checkout templates: a banner block, a cart metafield field, a pre-purchase offer, a delivery note, and a thank-you survey.
- First customer account templates: an order status block, an order action menu item with a modal, a full-page list, an order page form, and a profile block.
- Do not template the buyer journey intercept. The 2026-10 Buyer Journey page says it is deprecated in favour of a cart and checkout validation function.
- Do not template cart attributes. The Attributes API says to use cart metafields instead.

## Tried and ruled out
- Treating the validation function as a checkout UI template. The CLI ships it as `cart_checkout_validation`, a Function, not a UI extension.
- Treating post-purchase upsell as one of the five. It is a separate React extension type, not Preact on API 2026-10.

## Watch out
- The current Preact CLI scaffolds set `api_version = "2026-10"`. Several customer account tutorials still show `2025-10`.
- The App Home spacing table is the only published pixel scale. Checkout does not publish one, and merchant branding overrides the look.

In the code: docs/research/ext-screens.md and docs/research/ext-look.md.
