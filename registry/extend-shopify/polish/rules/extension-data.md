# Extension data rules

Rules for the bundle, for network calls, and for the buyer's personal data.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## EXT-PRF-01

- Check: measure
- Surfaces: checkout, customer-account
- Rule: The built bundle is at most 64 KB after Brotli quality 11 (65,536 bytes). A full-page customer account extension is 128 KB (131,072 bytes).
- Reason: Deploy rejects an extension over the limit. The full-page target is the only one with the larger cap.
- Source: [Bundle size](https://shopify.dev/docs/apps/build/app-extensions/optimize-bundle-size)

## EXT-PRF-02

- Check: measure
- Surfaces: checkout
- Rule: A network call that checkout is waiting on returns in under one second, and the extension paints a skeleton first so checkout is not blocked.
- Reason: App Store best practice 18 states the one-second budget. The performance page adds the skeleton so the page is not stuck on the call.
- Source: [App Store best practices](https://shopify.dev/docs/apps/launch/shopify-app-store/best-practices)

## EXT-PRF-03

- Check: review
- Surfaces: checkout
- Rule: Load buyer and checkout data from Shopify APIs, metafields or metaobjects. Call your own server only for data Shopify cannot store.
- Reason: A server round trip for data Shopify already has is the slow path.
- Source: [Extension performance](https://shopify.dev/docs/apps/build/checkout/extension-performance)

## EXT-PRF-04

- Check: review
- Surfaces: checkout
- Rule: Run independent requests together, and set a timeout so a slow host does not leave the extension hidden.
- Reason: One slow call in a series hides the extension until the last one returns.
- Source: [Extension performance](https://shopify.dev/docs/apps/build/checkout/extension-performance)

## EXT-PRF-05

- Check: review
- Surfaces: checkout
- Rule: A shopify.query call is a network call. Fetch what the first paint needs before render, so the skeleton stays up and the UI appears once.
- Reason: A query inside render flashes the skeleton, then the content, then a second layout.
- Source: [Extension performance](https://shopify.dev/docs/apps/build/checkout/extension-performance)

## EXT-PRF-06

- Check: review
- Surfaces: checkout, customer-account
- Rule: Do not ship react, moment, a full lodash, axios or Apollo Client in the bundle. Use Preact, a small date library or Intl, the built-in fetch and the platform data APIs.
- Reason: Those libraries blow the 64 KB cap on their own. The platform already provides the same jobs.
- Source: [Bundle size](https://shopify.dev/docs/apps/build/app-extensions/optimize-bundle-size)

## EXT-PRV-01

- Check: review
- Surfaces: checkout, customer-account
- Rule: Do not read protected customer data until Shopify has approved that access.
- Reason: Some privacy fields stay empty until the app is approved. Reading them earlier looks like a bug and breaks the review.
- Source: [Protected customer data](https://shopify.dev/docs/apps/launch/protected-customer-data)

## EXT-PRV-02

- Check: review
- Surfaces: checkout, customer-account
- Rule: Process the least personal data the feature needs, tell the merchant what and why, and do not use it for a purpose you did not state.
- Reason: Protected customer data access is scoped to the purpose you declared.
- Source: [Protected customer data](https://shopify.dev/docs/apps/launch/protected-customer-data)

## EXT-PRV-03

- Check: review
- Surfaces: checkout, customer-account
- Rule: Honour the buyer's consent, including a refusal to sell or share data. Writing consent requires collect_buyer_consent. Reading shopify.customerPrivacy does not.
- Reason: A write without the capability fails. A read is allowed so the extension can respect a refusal.
- Source: [Checkout capabilities](https://shopify.dev/docs/apps/build/checkout/capabilities)

## EXT-PRV-04

- Check: review
- Surfaces: customer-account
- Rule: A customer account consent banner checks shouldShowBanner and writes through the privacy APIs. Do not track consent in a homemade flag.
- Reason: Shopify already knows whether to show the banner. A local flag drifts from that.
- Source: [Footer](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/footer)

## EXT-PRV-05

- Check: review
- Surfaces: checkout, customer-account
- Rule: A session token proves the claims inside it. It does not prove the HTTP request came from Shopify. Do not trust a customer id taken from the query string.
- Reason: Anyone can put a customer id on a URL. The token's claims are the ones to check, and even those are not a request signature.
- Source: [Checkout capabilities](https://shopify.dev/docs/apps/build/checkout/capabilities)

## EXT-PRV-06

- Check: review
- Surfaces: checkout, customer-account
- Rule: A server that answers an extension fetch sends Access-Control-Allow-Origin: *.
- Reason: The worker origin can change. A fixed origin blocks the fetch.
- Source: [Checkout capabilities](https://shopify.dev/docs/apps/build/checkout/capabilities)

## EXT-PRV-07

- Check: review
- Surfaces: checkout
- Rule: Do not ask the buyer to type payment details into the extension.
- Reason: Card data belongs in Shopify's payment fields. An extension field is not a compliant place for it.
- Source: [App Store requirements](https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements)

## EXT-PRV-08

- Check: review
- Surfaces: checkout, customer-account
- Rule: If the app stores name, address, phone or email, the level 2 duties apply as well: encrypted backups, test data kept off production, limited staff access, an access log and an incident policy.
- Reason: Storing those fields raises the protected-data level. The extra duties are part of that level.
- Source: [Protected customer data](https://shopify.dev/docs/apps/launch/protected-customer-data)

## EXT-PRV-09

- Check: lint
- Surfaces: checkout, customer-account
- Rule: Put no secrets or tokens in extension code, such as an Admin API token, a payment key or a client secret.
- Reason: This is Polish's call. The bundle runs in the buyer's browser, so anyone can open it and read what is in it. Call your app's backend, which keeps the secret, or use the session token.
- Source: [Checkout capabilities](https://shopify.dev/docs/apps/build/checkout/capabilities)
