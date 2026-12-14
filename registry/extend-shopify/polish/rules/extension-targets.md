# Extension targets rules

Rules for where a checkout or customer account extension appears, how the file is written, and when it may stop the buyer.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## EXT-TGT-01

- Check: lint
- Surfaces: checkout
- Rule: Use s-announcement only on purchase.thank-you.announcement.render. No other checkout target allows it.
- Reason: That target is the only one whose component list includes s-announcement. Anywhere else the tag is not allowed.
- Source: [Thank you announcement](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/thank-you/announcement)

## EXT-TGT-02

- Check: lint
- Surfaces: checkout
- Rule: An address autocomplete target returns suggestions and renders no s-* tag.
- Reason: Those targets have an empty component list. A rendered component is not part of the address API.
- Source: [Address autocomplete](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/address)

## EXT-TGT-03

- Check: review
- Surfaces: checkout
- Rule: Put a custom field on the static target next to the step it belongs to. A shipping target does not render for an order that will not ship.
- Reason: A field on the wrong step is hidden, or it asks for something the order does not need.
- Source: [Fields and banners](https://shopify.dev/docs/apps/build/checkout/fields-banners/ux-for-fields)

## EXT-TGT-04

- Check: review
- Surfaces: checkout
- Rule: Treat a block's placement as the merchant's choice, and try every placement the extension says it supports.
- Reason: The block target can sit in more than one slot. A placement you never tried can hide the field.
- Source: [Checkout block](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/block)

## EXT-TGT-05

- Check: review
- Surfaces: checkout
- Rule: Do not put an action the buyer must take in the footer. The footer comes after the policy links.
- Reason: Buyers miss a required action that sits past the policies.
- Source: [Checkout footer](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/footer)

## EXT-TGT-06

- Check: review
- Surfaces: checkout
- Rule: While header, footer or order-summary content is still loading, keep the space with a skeleton paragraph or a spinner.
- Reason: Checkout lays out around the extension. A late arrival with no reserved space shifts the page.
- Source: [Checkout header](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/header)

## EXT-TGT-07

- Check: review
- Surfaces: checkout
- Rule: On a payment-method target, do not add buttons, fields or a second way to choose how to pay.
- Reason: The payment method target is for extra detail about the method the buyer already chose.
- Source: [Payment method](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/payment)

## EXT-TGT-08

- Check: review
- Surfaces: checkout
- Rule: On a per-option shipping, pickup or pickup-point target, show the long detail only for the option that is selected.
- Reason: Every option renders the target. Long copy on each one buries the choice.
- Source: [Shipping option](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/shipping)

## EXT-TGT-09

- Check: review
- Surfaces: checkout
- Rule: A cart-line target runs once per line. Do not make a fresh network call for every line without a cache. Read that line from shopify.target, and read the line id again after any cart change.
- Reason: An uncached call per line slows checkout, and a line id from before a cart change can point at the wrong line.
- Source: [Order summary](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/order-summary)

## EXT-TGT-10

- Check: review
- Surfaces: checkout, customer-account
- Rule: Declare a capability in shopify.extension.toml before the code uses it: api_access, network_access, collect_buyer_consent, and on checkout block_progress.
- Reason: The API stays closed until the toml turns it on. A call without the capability fails at runtime.
- Source: [Checkout capabilities](https://shopify.dev/docs/apps/build/checkout/capabilities)

## EXT-TGT-11

- Check: review
- Surfaces: checkout
- Rule: Information, shipping and payment step targets render only on Shopify Plus stores. Thank you and customer account pages are not in that limit.
- Reason: A non-Plus store never shows those step targets, so the extension looks missing.
- Source: [Fields and banners](https://shopify.dev/docs/apps/build/checkout/fields-banners/ux-for-fields)

## EXT-TGT-12

- Check: review
- Surfaces: checkout, customer-account
- Rule: Do not put two targets that never render on the same page into one extension. A checkout block bundled with an order-status block makes every render download code that cannot run there.
- Reason: The buyer downloads the whole extension for one target. The other target's code is dead weight.
- Source: [Bundle size](https://shopify.dev/docs/apps/build/app-extensions/optimize-bundle-size)

## EXT-TGT-13

- Check: lint
- Surfaces: checkout, customer-account
- Rule: Render only s-* elements. No raw HTML element, no class, className or style, and no style element. The page draws the merchant's brand.
- Reason: The extension cannot restyle checkout or customer accounts, and it cannot touch the real DOM.
- Source: [Web components](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components)

## EXT-TGT-14

- Check: review
- Surfaces: checkout, customer-account
- Rule: The extension runs in a worker, away from the page and from other extensions. It cannot read card data or the checkout DOM.
- Reason: A worker has no document and no access to another extension's state. Code that reaches for either fails.
- Source: [Checkout UI extensions](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10)

## EXT-TGT-15

- Check: lint
- Surfaces: checkout, customer-account
- Rule: Use only the components the target allows. A chat target allows s-chat only. The gift card and payment method detail targets do not allow s-image or s-banner.
- Reason: A tag the target does not allow is not drawn, or breaks the extension. The component list is part of each target.
- Source: [Checkout UI extension targets](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets), [Customer account UI extension targets](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets)

## EXT-PRE-01

- Check: lint
- Surfaces: checkout, customer-account
- Rule: Write the extension in Preact. Do not import react, react-dom or @shopify/ui-extensions-react, and do not call reactExtension.
- Reason: Since 2025-10 these surfaces ship Preact and s-* tags. The React entry point is the old style.
- Source: [Bundle size](https://shopify.dev/docs/apps/build/app-extensions/optimize-bundle-size)

## EXT-PRE-02

- Check: review
- Surfaces: checkout
- Rule: Do not start a network call, parse a large blob or boot a third-party SDK at module scope.
- Reason: That work runs before the first render and delays the whole checkout extension.
- Source: [Extension performance](https://shopify.dev/docs/apps/build/checkout/extension-performance)

## EXT-PRE-03

- Check: review
- Surfaces: checkout
- Rule: Read a shopify signal in the component that draws that value, so a change does not redraw the whole tree.
- Reason: A signal read at the root redraws every child when one value changes.
- Source: [Extension performance](https://shopify.dev/docs/apps/build/checkout/extension-performance)

## EXT-BLK-01

- Check: review
- Surfaces: checkout
- Rule: Stop the buyer with a cart and checkout validation function. buyerJourney.intercept is deprecated and will be removed.
- Reason: The Buyer Journey page says to use a validation function. The navigation target's older advice still names the intercept.
- Source: [Buyer Journey API](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/target-apis/checkout-apis/buyer-journey-api)

## EXT-BLK-02

- Check: lint
- Surfaces: checkout
- Rule: Do not call buyerJourney.intercept or useBuyerJourneyIntercept. Use a cart and checkout validation function instead.
- Reason: The intercept is deprecated. Declaring block_progress does not make the old call the right tool.
- Source: [Buyer Journey API](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/target-apis/checkout-apis/buyer-journey-api)

## EXT-BLK-03

- Check: review
- Surfaces: checkout
- Rule: A block tells the buyer why. Pass field errors to checkout, or render the reason in the extension.
- Reason: A silent block looks like a broken Pay button. The buyer needs the reason.
- Source: [Buyer Journey API](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/target-apis/checkout-apis/buyer-journey-api)

## EXT-BLK-04

- Check: review
- Surfaces: checkout
- Rule: When canBlockProgress is false, the block is ignored and checkout continues. Show a warning the merchant and the buyer can see.
- Reason: The capability can be off. Code that only blocks, and never warns, then does nothing.
- Source: [Checkout capabilities](https://shopify.dev/docs/apps/build/checkout/capabilities)

## EXT-BLK-05

- Check: review
- Surfaces: checkout
- Rule: Rendering before the pay button does not stop the buyer. Only a validation function does, and only when the merchant allowed it.
- Reason: A banner above Pay is information. It is not a block.
- Source: [Checkout navigation](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/navigation)

## EXT-BLK-06

- Check: review
- Surfaces: checkout
- Rule: Do not add a countdown timer to checkout.
- Reason: A timer pressures the buyer. The App Store requirements forbid it.
- Source: [App Store requirements](https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements)

## EXT-BLK-07

- Check: review
- Surfaces: checkout
- Rule: When the extension selects among shipping prices, the cheapest option is the one selected.
- Reason: A pre-selected expensive rate looks like the store chose it. The cheapest must be the default.
- Source: [App Store best practices](https://shopify.dev/docs/apps/launch/shopify-app-store/best-practices)

## EXT-BLK-08

- Check: review
- Surfaces: customer-account
- Rule: A customer account extension cannot block checkout. Its capability list has no block_progress.
- Reason: Customer accounts are after the purchase. There is no buyer-journey block to call.
- Source: [Customer account capabilities](https://shopify.dev/docs/apps/build/customer-accounts/capabilities)

## CAC-PAG-01

- Check: lint
- Surfaces: customer-account
- Rule: The root of a full-page target is s-page.
- Reason: The full-page target draws the page chrome from s-page. Another root leaves the page without a heading and actions.
- Source: [Full page](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/full-page)

## CAC-PAG-02

- Check: review
- Surfaces: customer-account
- Rule: Use customer-account.order.page.render when the page needs the order. Use customer-account.page.render when it does not.
- Reason: The order page target receives the order. The plain page target does not.
- Source: [Full page](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/full-page)

## CAC-PAG-03

- Check: review
- Surfaces: customer-account
- Rule: Move inside the extension with navigation.navigate, or with a relative URL or an extension: link. The page URL itself stays stable and can be shared.
- Reason: A full page has a real URL. Replacing it with an in-app route breaks a link the customer saved.
- Source: [Full page](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/full-page)

## CAC-PAG-04

- Check: review
- Surfaces: customer-account
- Rule: The page heading states the page in a few words. The header holds one primary action, and at most one more.
- Reason: A long heading and a row of buttons fight the page chrome customer accounts already draw.
- Source: [Page](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/layout-and-structure/page)

## CAC-ACT-01

- Check: review
- Surfaces: customer-account
- Rule: An order action ships both customer-account.order.action.menu-item.render and customer-account.order.action.render. The menu button omits href so the modal opens.
- Reason: The menu item without the action target has nothing to open. An href navigates away instead of opening the modal.
- Source: [Order actions](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/order-actions)

## CAC-ACT-02

- Check: review
- Surfaces: customer-account
- Rule: The action modal asks only for what that step needs. A flow with several steps is a full page, not a taller modal.
- Reason: A modal is one decision. A multi-step flow belongs on a page the customer can leave and return to.
- Source: [Customer account action](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/actions/customer-account-action)

## CAC-ACT-03

- Check: review
- Surfaces: customer-account
- Rule: The modal body is s-customer-account-action, with the decision and the outcome visible before the customer confirms.
- Reason: The action component supplies the modal chrome. Hiding the outcome until after confirm surprises the customer.
- Source: [Customer account action](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/actions/customer-account-action)

## CAC-ORD-01

- Check: review
- Surfaces: customer-account
- Rule: Read shopify.order.value only after it is defined. It is empty on the first render.
- Reason: The first render has no order yet. Reading it as if it were there throws or shows a blank card.
- Source: [Order status](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/order-status)

## CAC-ORD-02

- Check: review
- Surfaces: customer-account
- Rule: An announcement on the order status page is about that order and can name it. An announcement on the order index can be general, and it stays short because the customer can dismiss it.
- Reason: A general promo on one order's status page is the wrong place. An index announcement that runs long is cut off.
- Source: [Order status](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/order-status)

## CAC-ORD-03

- Check: review
- Surfaces: customer-account
- Rule: A B2B profile target checks purchasingCompany before it renders company UI. A shopper who is not a company sees nothing from that block.
- Reason: The target can render for a shopper with no company. Company fields would be empty or wrong.
- Source: [Profile page B2B](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/profile-page-b2b)

## CAC-ORD-04

- Check: review
- Surfaces: customer-account
- Rule: A company-location target renders once per location. Use shopify.locationId so each instance shows that location.
- Reason: Without the location id, every instance shows the same place.
- Source: [Profile page B2B](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/profile-page-b2b)

## CAC-ORD-05

- Check: review
- Surfaces: customer-account
- Rule: An action that should wait until delivery has a merchant setting for shops that never send a tracking number.
- Reason: Without tracking, Shopify cannot know the order was delivered, so the action would never appear.
- Source: [Customer account UX](https://shopify.dev/docs/apps/build/customer-accounts/ux)

## CAC-ORD-06

- Check: review
- Surfaces: customer-account
- Rule: Footer, profile, fulfillment and payment blocks stay light. A heavy fetch there shifts the native card around it.
- Reason: Those targets sit inside Shopify's own cards. A slow extension moves the card the customer is reading.
- Source: [Footer](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/footer)
