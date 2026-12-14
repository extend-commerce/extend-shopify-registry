# Empty states rules

Rules for the empty state component and the copy inside it.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## EMP-01

- Check: review
- Rule: Use `s-empty-state` anywhere a resource can be blank (list, table, unconfigured feature, filter with no results).
- Reason: Shopify's empty state component documentation says so. Read the source for the original wording.
- Source: [Empty state component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state)

## EMP-02

- Check: review
- Rule: The heading names the cause. The action names the next step. "No products" alone is not enough.
- Reason: Shopify's empty state component documentation says so. Read the source for the original wording.
- Source: [Empty state component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state)

## EMP-03

- Check: review
- Rule: Put the action that fixes the empty state in `primary-action`. Only one alternative goes in `secondary-actions`.
- Reason: Shopify's empty state component documentation says so. Read the source for the original wording.
- Source: [Empty state component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state)

## EMP-04

- Check: review
- Rule: Write different copy for "nothing exists yet" and "filter matched nothing". The second tells how to change the filter.
- Reason: Shopify's empty state component documentation says so. Read the source for the original wording.
- Source: [Empty state component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state)

## EMP-05

- Check: review
- Rule: The graphic is optional and is one icon or image. Skip it in dense views.
- Reason: Shopify's empty state component documentation says so. Read the source for the original wording.
- Source: [Empty state component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state)

## EMP-06

- Check: review
- Rule: Empty states in conversational areas use articles in headings (Secure your account with two-step authentication).
- Reason: Shopify's grammar and mechanics guidelines say so. Read the source for the original wording.
- Source: [Grammar and mechanics guidelines](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)

## EMP-07

- Check: review
- Rule: An admin block extension has an empty state that says what the block does and what data it will show.
- Reason: Shopify's app structure guidelines say so. Read the source for the original wording.
- Source: [App structure guidelines](https://shopify.dev/docs/apps/design/app-structure)

## EMP-08

- Check: review
- Rule: Make empty-state buttons do the real task, for example opening Shopify's own create flow through the Intents API.
- Reason: Shopify's resource index template say so. Read the source for the original wording.
- Source: [Resource index template](https://shopify.dev/docs/api/app-home/latest/patterns/templates/resource-index)

## EMP-09

- Check: review
- Rule: For a non-empty status message, use a banner, not an empty state.
- Reason: Shopify's empty state component documentation says so. Read the source for the original wording.
- Source: [Empty state component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state)

## POS-FDB-16

- Check: review
- Surfaces: pos
- Rule: Use s-empty-state for no results, an empty list, first use and no data. The heading and subheading say what is missing and what to do, and the primary-action slot holds the fix.
- Reason: Shopify's Empty state page says so. Read the source for the original wording.
- Source: [Empty state](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/empty-state)

## POS-FDB-17

- Check: lint
- Surfaces: pos
- Rule: Draw the empty state graphic with an s-icon of type alert-circle, search or info. Nothing else.
- Reason: Shopify's Empty state page says so. Read the source for the original wording.
- Source: [Empty state](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/empty-state)

## POS-FDB-18

- Check: review
- Surfaces: pos
- Rule: Write different empty copy for "nothing here yet" and "the filter matched nothing".
- Reason: Shopify's Empty state page says so. Read the source for the original wording.
- Source: [Empty state](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/empty-state)

## POS-FDB-22

- Check: review
- Surfaces: pos
- Rule: Use s-empty-state for an empty or error view. Do not build one by hand from a stack, an icon and a button.
- Reason: Shopify says nothing on this as one rule. This is Polish's call, taken from Shopify's Empty state page.
- Source: [Empty state](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/empty-state)

## EXT-FDB-08

- Check: review
- Surfaces: customer-account
- Rule: On an order-status inline target, render nothing when there is nothing to show. Do not leave an empty card.
- Reason: An empty card on the order status page is a hole in Shopify's layout. The target should return nothing.
- Source: [Order status](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/order-status)
