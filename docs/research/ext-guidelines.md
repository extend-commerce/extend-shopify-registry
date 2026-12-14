# Checkout and customer account guidelines as rule candidates

Research for Polish phase three. Docs opened on 2026-12-15. API version asked for: 2026-10.

The live pages at `/2026-10/` returned `api_version: 2026-10`. Shopify.dev's `latest` alias on those same pages also carried `api_version: 2026-10` in the page front matter. The Shopify AI Toolkit's version list, read the same day, still names 2026-07 as the latest for `polaris-checkout-extensions` and `polaris-customer-account-extensions`. This note follows the pages, not that list.

## The answer

Checkout UI extensions and customer account UI extensions do have design and content rules. They are not one guideline. They are spread across UX guides, each target's best practices, each component's best practices, the localization pages, the capability pages, the performance and bundle pages, and the App Store rules that name checkout.

What that means for phase three:

1. Buyers are the audience. The admin content guide is written for merchants in the admin. Customer account UX says the words on the screen represent the merchant, and the app's own name stays off the screen. Checkout UX points at the same merchant-to-customer idea. Admin voice does not transfer whole.
2. Structure is looser than POS. A checkout UI target allows 56 of the 57 checkout components. The missing one is `s-announcement`, and only `purchase.thank-you.announcement.render` allows it. The two address-autocomplete targets allow no components. Every customer account UI target that has a component list allows all 60. A menu item is not limited to one button the way POS is.
3. Checkout can stop the buyer. That needs the `block_progress` capability, and the Buyer Journey intercept that does it is marked deprecated in favour of a validation function. Customer accounts have no `block_progress` capability.
4. The hard numbers are the bundle and the drop zone. UI extensions on API 2025-10 and later are limited to 64 KB after Brotli quality 11. A full-page customer account extension is 128 KB. A drop zone is at least 100 by 100 px. App Store best practice 18 also says a checkout network call stays under one second.
5. Information, shipping, and payment step targets are Shopify Plus only. Thank you and customer account pages are not in that sentence.

Post-purchase upsells, payment customizations, and delivery customizations are linked from the checkout UX index and were opened. They are different surfaces. Post-purchase uses its own components (`TextBlock`, not `s-*`) and is in beta. Payment and delivery UX pages are admin screens for Shopify Functions. They are not in the tables below. App Store items that name them are listed under "Named, but a different surface".

`https://polaris.shopify.com/content/merchant-to-customer` and `https://polaris.shopify.com/foundations/accessibility` both redirected to the Polaris API index. The merchant-to-customer wording those UX pages point at is unverified. The app content guide that did load is the admin one: [Content](https://shopify.dev/docs/apps/design/content).

## How to read the tables

- Surfaces: `checkout`, `customer account`, or `both`.
- Check: `lint` means a script can catch it from code or strings. `review` needs judgement. `measure` needs a running app or a built bundle.
- Related: an existing Polish rule with the same idea. A blank related cell means phase one and phase two have nothing close.
- A rule marked inferred is a reading across two pages, not a sentence Shopify wrote. A rule marked unverified could not be confirmed on a page that loaded.

Rule text is written fresh. It is one requirement. It is not a copy of the source page.

## Targets, structure, capabilities

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| EXT-TGT-01 | Render `s-announcement` only on `purchase.thank-you.announcement.render`. Every other checkout target's component list leaves it out. | checkout | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/thank-you/announcement | |
| EXT-TGT-02 | The address autocomplete targets render no components. Return suggestion data. Do not render an `s-*` tag. | checkout | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/address | |
| EXT-TGT-03 | Put a custom field on a static target beside the step it belongs to. A shipping target does not render when the order will not ship. | checkout | review | https://shopify.dev/docs/apps/build/checkout/fields-banners/ux-for-fields | |
| EXT-TGT-04 | A block's place is the merchant's choice. Test every placement reference the extension claims to support. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/block | |
| EXT-TGT-05 | Do not put an action the buyer must take in the footer. The footer sits after the policy links. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/footer | |
| EXT-TGT-06 | While header, footer, or order-summary content is still loading, hold the space with a skeleton paragraph or a spinner. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/header | POS-FDB-19 |
| EXT-TGT-07 | On a payment-method target, do not add buttons, fields, or a second way to choose how to pay. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/payment | |
| EXT-TGT-08 | On a per-option shipping, pickup, or pickup-point target, show the long detail only for the option that is selected. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/shipping | |
| EXT-TGT-09 | A cart-line target runs once per line. Do not make a fresh network call for every line without a cache. Read that line from `shopify.target`, and read the line id again after any cart change. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/order-summary | |
| EXT-TGT-10 | Declare a capability in `shopify.extension.toml` before the code uses it: `api_access`, `network_access`, `collect_buyer_consent`, and, on checkout, `block_progress`. | both | review | https://shopify.dev/docs/apps/build/checkout/capabilities | |
| EXT-TGT-11 | Targets on the information, shipping, and payment steps render only for Shopify Plus stores. Thank you and customer account pages are outside that sentence. | checkout | review | https://shopify.dev/docs/apps/build/checkout/fields-banners/ux-for-fields | |
| EXT-TGT-12 | Do not put two targets that never render on the same page into one extension. A checkout block bundled with an order-status block makes every render download code that cannot run there. | both | review | https://shopify.dev/docs/apps/build/app-extensions/optimize-bundle-size | |
| EXT-TGT-13 | Render only `s-*` elements. No raw HTML element, no `class`, `className`, or `style`, and no `<style>`. The page draws the merchant's brand. The extension cannot restyle it and cannot touch the real DOM. | both | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components | POS-VIS-03 |
| EXT-TGT-14 | The extension runs in a worker, away from the page and from other extensions. It cannot read card data or the checkout DOM. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10 | POS-TGT-11 |

Customer account targets that list components each list 60, including the order action menu item. There is no reduced allow-list to lint the way POS blocks are linted. Confirmed on each target group page under https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets.

## Code style

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| EXT-PRE-01 | Write the extension in Preact. Do not import `react`, `react-dom`, or `@shopify/ui-extensions-react`. Do not call `reactExtension`. The bundle guide names Preact as the runtime. | both | lint | https://shopify.dev/docs/apps/build/app-extensions/optimize-bundle-size | POS-TGT-12 |
| EXT-PRE-02 | Do not start a network call, parse a large blob, or boot a third-party SDK at module scope. That work runs before the first render. | checkout | review | https://shopify.dev/docs/apps/build/checkout/extension-performance | |
| EXT-PRE-03 | Read a `shopify` signal in the component that draws that value, so a change does not redraw the whole tree. | checkout | review | https://shopify.dev/docs/apps/build/checkout/extension-performance | |

EXT-PRE-02 and EXT-PRE-03 are checkout performance-page rules. The customer account overview does not repeat them. Applying them there would be inferred.

`shopify` is a global. Both API overviews show an ESLint `globals` entry so the name is not flagged. That is a project setup note, not a buyer-facing rule.

## Components and layout

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| EXT-CMP-01 | One primary button in a given context. Supporting actions are secondary. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/button | ACT-05 |
| EXT-CMP-02 | Button text names the action. It is not "OK", "Submit", "Yes", or "Click here". | both | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/button | ACT-09 |
| EXT-CMP-03 | A button whose handler does async work sets `loading` while that work runs. | both | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/button | POS-ACT-04 |
| EXT-CMP-04 | A destructive button uses `tone="critical"`, and it sits apart from the safe actions. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/button | ACT-08 |
| EXT-CMP-05 | A link navigates. A button changes state. An external URL opens with `target="_blank"`. Link text names the destination. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/link | CON-09 |
| EXT-CMP-06 | Do not put a button or a link inside `s-clickable`. | both | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/clickable | |
| EXT-CMP-07 | Do not open a modal from inside a modal. | both | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/modal | |
| EXT-CMP-08 | Do not put a scroll box inside a scroll box. | both | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/layout-and-structure/scroll-box | |
| EXT-CMP-09 | A modal has a heading, one clear primary action, and a way to leave. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/modal | LAY-30 |
| EXT-CMP-10 | Use modal size `small` for a short confirm and `base` for a form. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/modal | |
| EXT-CMP-11 | Do not put an error or a required step only in a tooltip or a popover. Those close without a decision. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/tooltip | |
| EXT-CMP-12 | Tie a tooltip to its trigger with `interestFor` and a matching `id`. | both | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/tooltip | |
| EXT-CMP-13 | Use a sheet for a consent decision. On checkout, the `primary-action` slot holds at most two buttons and `secondary-actions` holds one. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/sheet | |
| EXT-CMP-14 | A badge is a short status word beside the thing it describes. It is not tappable. One word is the aim. Two words stay in sentence case. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/feedback-and-status-indicators/badge | TAB-12 |
| EXT-CMP-15 | Announcement copy fits the bar. Longer copy is a short teaser that opens a modal. Content past the expanded height is cut off, with no scroll. | both | review | https://shopify.dev/docs/apps/build/checkout/thank-you-order-status/ux-for-announcement-bar | |
| EXT-CMP-16 | A section has a visible heading, or an `accessibilityLabel` when a visible heading would be wrong. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/layout-and-structure/section | |
| EXT-CMP-17 | An icon that carries meaning sits with text. The same action uses the same icon everywhere. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/media-and-visuals/icon | VIS-13 |
| EXT-CMP-18 | An image has `alt` text that says what the image is for. Decorative marks use `s-icon`, not an image. | both | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/media-and-visuals/image | ACC-06 |
| EXT-CMP-19 | A customer account button group puts one button in `primary-action` and the rest in `secondary-actions`. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/actions/button-group | ACT-05 |
| EXT-CMP-20 | A full-page menu sits at the upper right, labels start with a verb in sentence case, and the risky action is not the first item. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/actions/menu | ACT-14 |

EXT-CMP-13's slot counts are on the checkout sheet page. The customer account sheet page lists consent behaviour and one sheet at a time, and does not state those slot counts.

## Forms and input

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| EXT-FRM-01 | Every field has a visible `label`, or a label kept for assistive tech with `labelAccessibilityVisibility`. | both | lint | https://shopify.dev/docs/api/polaris/using-polaris-web-components | ACC-05 |
| EXT-FRM-02 | Mark a field the buyer may skip as optional. | both | review | https://shopify.dev/docs/apps/build/checkout/ux-for-checkout | |
| EXT-FRM-03 | When a field asks for personal data, the label says why. A date of birth for alcohol says that. A phone number says what it is for. | both | review | https://shopify.dev/docs/apps/build/checkout/ux-for-checkout | FRM-17 |
| EXT-FRM-04 | Hide the extra field until the buyer asks for it, and keep what they typed if they close it and open it again. | checkout | review | https://shopify.dev/docs/apps/build/checkout/fields-banners/ux-for-fields | |
| EXT-FRM-05 | A switch takes effect when it flips. A checkbox waits until submit. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/forms/switch | POS-FRM-11 |
| EXT-FRM-06 | A form has one submit button. | both | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/forms/form | |
| EXT-FRM-07 | A field error is shown on that field. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/forms/checkbox | ERR-17 |
| EXT-FRM-08 | Do not ask again for a value the standard checkout form already collects, including payment details. | checkout | review | https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements | |
| EXT-FRM-09 | A consent control uses a supported policy, and the extension declares `collect_buyer_consent` before it writes consent. | both | review | https://shopify.dev/docs/apps/build/checkout/capabilities | |
| EXT-FRM-10 | An optional charge starts unchecked. The buyer opts in. The price is visible beside the control, not only inside a sentence. | checkout | review | https://shopify.dev/docs/apps/launch/shopify-app-store/best-practices | |
| EXT-FRM-11 | A drop zone is at least 100 by 100 px. | both | measure | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/forms/drop-zone | |
| EXT-FRM-12 | Four or more options use a select. A choice list stays short. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/forms/select | |
| EXT-FRM-13 | Do not pre-fill a password field. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/forms/password-field | |

## Banners, errors, loading, empty

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| EXT-FDB-01 | A spinner has an `accessibilityLabel`, or text beside it that names the wait. Use a spinner for a region, not for a button. A button uses `loading`. | both | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/feedback-and-status-indicators/spinner | WRD-01 |
| EXT-FDB-02 | Use one banner for the message that matters. `critical` means the buyer is blocked. `warning` needs attention. `success` confirms. `info` is general. | both | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/feedback-and-status-indicators/banner | ERR-07 |
| EXT-FDB-03 | An informational banner can be dismissed. A `critical` banner stays until the problem is resolved. | both | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/feedback-and-status-indicators/banner | |
| EXT-FDB-04 | An error the customer must act on is a banner with tone `warning` or `critical`, not a toast. | customer account | review | https://shopify.dev/docs/apps/build/customer-accounts/ux | ERR-04 |
| EXT-FDB-05 | A toast is a few words in the past tense, with no link and no button. Only one shows at a time, and the extension cannot choose how long it stays. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/target-apis/platform-apis/toast-api | ERR-11 |
| EXT-FDB-06 | An error says what went wrong and how to fix it. | both | review | https://shopify.dev/docs/apps/build/customer-accounts/ux | ERR-03 |
| EXT-FDB-07 | When a checkout mutation fails, put the control back to the state it had before the click. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/information | |
| EXT-FDB-08 | On an order-status inline target, render nothing when there is nothing to show. Do not leave an empty card. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/order-status | EMP-01 |
| EXT-FDB-09 | A skeleton matches the shape of the content it stands in for. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/typography-and-content/skeleton-paragraph | |
| EXT-FDB-10 | Checkout has no toast API. Confirmation and failure stay on the page. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components | ERR-01 |

EXT-FDB-10 is the absence of a toast in the checkout component index and the checkout target API list opened this session. It is not a sentence that says "do not use a toast".

## Blocking the buyer

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| EXT-BJ-01 | Block checkout with a cart and checkout validation function. `buyerJourney.intercept` is deprecated and slated for removal. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/target-apis/checkout-apis/buyer-journey-api | |
| EXT-BJ-02 | If the code still calls `buyerJourney.intercept` or `useBuyerJourneyIntercept`, `shopify.extension.toml` sets `block_progress`. | checkout | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/target-apis/checkout-apis/buyer-journey-api | |
| EXT-BJ-03 | A block tells the buyer why. Pass field errors to checkout, or render the reason in the extension. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/target-apis/checkout-apis/buyer-journey-api | ERR-03 |
| EXT-BJ-04 | When `canBlockProgress` is false, the block is ignored and checkout continues. Show a warning the merchant and the buyer can see. | checkout | review | https://shopify.dev/docs/apps/build/checkout/capabilities | |
| EXT-BJ-05 | Rendering before the pay button does not stop the buyer. Only an intercept does, and only when the merchant allowed it. | checkout | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/navigation | |
| EXT-BJ-06 | Do not add a countdown timer to checkout. | checkout | review | https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements | |
| EXT-BJ-07 | When the extension selects among shipping prices, the cheapest option is the one selected. | checkout | review | https://shopify.dev/docs/apps/launch/shopify-app-store/best-practices | |
| EXT-BJ-08 | Customer account extensions cannot block checkout. Their capability list has no `block_progress`. | customer account | review | https://shopify.dev/docs/apps/build/customer-accounts/capabilities | |

The navigation target's own best practices still tell you to call `buyerJourney.intercept()`. The Buyer Journey page, opened the same day, says that method is deprecated. EXT-BJ-01 follows the API page's caution. The clash is in "Where the surfaces disagree".

## Copy for buyers

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| EXT-CPY-01 | Every string a buyer can read comes from a locale file through `translate()`. Locale values contain no HTML. | both | lint | https://shopify.dev/docs/apps/build/checkout/localized-checkout-ui-extensions | POS-CPY-05 |
| EXT-CPY-02 | Ship one `*.default.json`. Lookup order is the customer locale, that language, the shop locale, that language, then the default file. | both | review | https://shopify.dev/docs/apps/build/checkout/localized-checkout-ui-extensions | POS-CPY-08 |
| EXT-CPY-03 | A plural call passes one `count`, and the locale defines every plural key that language uses. | both | review | https://shopify.dev/docs/apps/build/checkout/localized-checkout-ui-extensions | GRM-28 |
| EXT-CPY-04 | Do not write a phrase whose grammar depends on a changing numeric range, such as "5 to 10 left". | both | review | https://shopify.dev/docs/apps/build/checkout/localized-checkout-ui-extensions | POS-CPY-06 |
| EXT-CPY-05 | Format numbers, currency, and dates with `i18n`, or with `Intl.NumberFormat`, `Intl.DateTimeFormat`, or `Intl.PluralRules`. No other `Intl` constructor. | both | review | https://shopify.dev/docs/apps/build/checkout/localized-checkout-ui-extensions | GRM-28 |
| EXT-CPY-06 | The words sound like the merchant talking to their customer. The app name, logo, and "supported by" line stay off the buyer UI. | both | review | https://shopify.dev/docs/apps/build/customer-accounts/ux | VOI-01 |
| EXT-CPY-07 | A price the buyer will pay is shown next to the control that adds it. | checkout | review | https://shopify.dev/docs/apps/build/checkout/ux-for-checkout | |
| EXT-CPY-08 | A product offer shows at most two products, and each product's name, image, and price match the merchant's store. | checkout | review | https://shopify.dev/docs/apps/build/checkout/product-offers/ux-for-pre-purchase-product-offers | |
| EXT-CPY-09 | Do not promote the app, a related app, or a review ask in the extension. | checkout | review | https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements | |
| EXT-CPY-10 | A fulfillment or payment status label is one to three words in sentence case. | customer account | review | https://shopify.dev/docs/apps/build/customer-accounts/ux | GRM-02 |
| EXT-CPY-11 | Headings, buttons, and menu labels are sentence case and have no ending punctuation. | both | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/layout-and-structure/page | GRM-02 |
| EXT-CPY-12 | Chat on a checkout page is real-time customer service, and it is the app's core feature. It is not a promo slot. | checkout | review | https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements | |

Customer account localization uses the same fallback order, the same plural rules, the same HTML ban, and the same three `Intl` constructors: https://shopify.dev/docs/apps/build/customer-accounts/localization. It does not repeat the Plus limit, and it does not say localization is checkout-only. Checkout's localization page says post-purchase extensions are not localized.

## Performance and bundle

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| EXT-PRF-01 | The built bundle is at most 64 KB after Brotli quality 11 (65,536 bytes). A full-page customer account extension is 128 KB (131,072 bytes). Deploy enforces it per extension. | both | measure | https://shopify.dev/docs/apps/build/app-extensions/optimize-bundle-size | POS-TGT-09 |
| EXT-PRF-02 | A network call that checkout is waiting on returns in under one second, and the extension paints a skeleton first so checkout is not blocked. | checkout | measure | https://shopify.dev/docs/apps/launch/shopify-app-store/best-practices | BFS-01 |
| EXT-PRF-03 | Load buyer and checkout data from Shopify APIs, metafields, or metaobjects. Call your own server only for data Shopify cannot store. | checkout | review | https://shopify.dev/docs/apps/build/checkout/extension-performance | |
| EXT-PRF-04 | Run independent requests together, and set a timeout so a slow host does not leave the extension hidden. | checkout | review | https://shopify.dev/docs/apps/build/checkout/extension-performance | |
| EXT-PRF-05 | A `shopify.query()` call is a network call. Fetch what the first paint needs before `render`, so the skeleton stays up and the UI appears once. | checkout | review | https://shopify.dev/docs/apps/build/checkout/extension-performance | |
| EXT-PRF-06 | Do not ship `react`, `moment`, a full `lodash`, `axios`, or Apollo Client in the bundle. Use Preact, a small date library or `Intl`, the built-in `fetch`, and the platform data APIs. | both | review | https://shopify.dev/docs/apps/build/app-extensions/optimize-bundle-size | POS-TGT-12 |

EXT-PRF-02 is App Store best practice 18, which says it applies to custom apps as well as public apps. The one-second figure is not repeated on the checkout performance page. That page says to keep calls fast and to set a timeout, without a number.

## Privacy and protected data

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| EXT-PRV-01 | Do not read protected customer data until Shopify has approved that access. Some privacy fields require it. | both | review | https://shopify.dev/docs/apps/launch/protected-customer-data | |
| EXT-PRV-02 | Process the least personal data that the feature needs, tell the merchant what and why, and do not use it for a purpose you did not state. | both | review | https://shopify.dev/docs/apps/launch/protected-customer-data | |
| EXT-PRV-03 | Honour the buyer's consent, including a refusal to sell or share data. Writing consent requires `collect_buyer_consent`. Reading `shopify.customerPrivacy` does not. | both | review | https://shopify.dev/docs/apps/build/checkout/capabilities | |
| EXT-PRV-04 | A customer account consent banner checks `shouldShowBanner` and writes through the privacy APIs. Do not track consent in a homemade flag. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/footer | |
| EXT-PRV-05 | A session token proves the claims inside it. It does not prove the HTTP request came from Shopify. Do not trust a customer id taken from the query string. | both | review | https://shopify.dev/docs/apps/build/checkout/capabilities | |
| EXT-PRV-06 | A server that answers an extension `fetch` sends `Access-Control-Allow-Origin: *`. The worker origin can change. | both | review | https://shopify.dev/docs/apps/build/checkout/capabilities | |
| EXT-PRV-07 | Do not ask the buyer to type payment details into the extension. | checkout | review | https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements | |
| EXT-PRV-08 | If the app stores name, address, phone, or email, the level 2 duties apply as well: encrypted backups, test data kept off production, limited staff access, an access log, and an incident policy. | both | review | https://shopify.dev/docs/apps/launch/protected-customer-data | |

Customer account network access uses the same CORS and session-token warnings: https://shopify.dev/docs/apps/build/customer-accounts/capabilities.

## Accessibility

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| EXT-ACC-01 | A scroll box has an `accessibilityLabel` that says what scrolls. | both | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/layout-and-structure/scroll-box | |
| EXT-ACC-02 | An `s-clickable` whose content has no visible text has an `accessibilityLabel`. | both | lint | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/clickable | ACC-04 |
| EXT-ACC-03 | A payment icon has an `accessibilityLabel`. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/media-and-visuals/payment-icon | ACC-04 |
| EXT-ACC-04 | Heading levels step through `s-heading`. Do not skip a level to get a size. | both | review | https://shopify.dev/docs/api/polaris/using-polaris-web-components | ACC-02 |
| EXT-ACC-05 | The extension can be completed with a keyboard. Platform components supply the semantics and the contrast. Do not rebuild a control to change that. | both | review | https://shopify.dev/docs/api/polaris/using-polaris-web-components | ACC-01 |
| EXT-ACC-06 | On touch devices, do not hide something the buyer needs inside a hover tooltip. | both | review | https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/tooltip | |
| EXT-ACC-07 | A customer account page is laid out on a 12-column grid. Below the 1000 dp breakpoint the content is one column. An order-status-like split is 7 columns and 5. | customer account | review | https://shopify.dev/docs/apps/build/customer-accounts/ux | LAY-20 |
| EXT-ACC-08 | Test checkout on a phone, on desktop, as a guest, and in Shop Pay, with ship and pickup and with a digital cart. Targets move between guest checkout and Shop Pay. | checkout | review | https://shopify.dev/docs/apps/build/checkout/ux-for-checkout | |

No page opened this session states a contrast ratio for these components. Admin VIS contrast numbers are not confirmed here.

## Customer account full pages

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| CAC-PAG-01 | The root of a full-page target is `s-page`. | customer account | lint | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/full-page | POS-MOD-16 |
| CAC-PAG-02 | Use `customer-account.order.page.render` when the page needs the order. Use `customer-account.page.render` when it does not. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/full-page | |
| CAC-PAG-03 | Move inside the extension with `navigation.navigate()`, or with a relative URL or an `extension:` link. The page URL itself is stable and can be shared. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/full-page | |
| CAC-PAG-04 | The page heading states the page in a few words. The header holds one primary action, and at most one more. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/layout-and-structure/page | |

## Customer account order actions

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| CAC-ACT-01 | An order action ships both `customer-account.order.action.menu-item.render` and `customer-account.order.action.render`. The menu button omits `href` so the modal opens. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/order-actions | |
| CAC-ACT-02 | The action modal asks only for what that step needs. A flow with several steps is a full page, not a taller modal. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/actions/customer-account-action | |
| CAC-ACT-03 | The modal body is `s-customer-account-action`, with the decision and the outcome visible before the customer confirms. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/actions/customer-account-action | |

## Customer account order blocks

| ID | Rule | Surfaces | Check | Source | Related |
| --- | --- | --- | --- | --- | --- |
| CAC-ORD-01 | Read `shopify.order.value` only after it is defined. It is empty on the first render. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/order-status | |
| CAC-ORD-02 | An announcement on the order status page is about that order and can name it. An announcement on the order index can be general, and it stays short because the customer can dismiss it. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/order-status | |
| CAC-ORD-03 | A B2B profile target checks `purchasingCompany` before it renders company UI. A shopper who is not a company sees nothing from that block. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/profile-page-b2b | |
| CAC-ORD-04 | A company-location target renders once per location. Use `shopify.locationId` so each instance shows that location. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/profile-page-b2b | |
| CAC-ORD-05 | An action that should wait until delivery has a merchant setting for shops that never send a tracking number. Without tracking, Shopify cannot know the order was delivered. | customer account | review | https://shopify.dev/docs/apps/build/customer-accounts/ux | |
| CAC-ORD-06 | Footer, profile, fulfillment, and payment blocks stay light. A heavy fetch there shifts the native card around it. | customer account | review | https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/targets/footer | |

## Lint candidates: what a check would match

Each lint rule below is a text or markup check. It does not follow imports, variables, or spread props. The same limit phase two accepted for the POS scanner applies here.

### EXT-TGT-01

Match an `s-announcement` opening tag when the file's target is a checkout target other than `purchase.thank-you.announcement.render`.

Failing:

```tsx
// target: purchase.checkout.block.render
<s-announcement>Free shipping over $50</s-announcement>
```

Passing:

```tsx
// target: purchase.thank-you.announcement.render
<s-announcement>Track this order</s-announcement>
```

False positives: the tag inside a comment, or a string that documents the component. Customer account announcement targets are allowed to use it, so the check must know the target.

### EXT-TGT-02

Match any `s-*` opening tag when the target is `purchase.address-autocomplete.suggest` or `purchase.address-autocomplete.format-suggestion`.

Failing:

```tsx
<s-text>151 O'Connor St</s-text>
```

Passing: a function that returns `{ id, label }` and renders nothing.

False positives: an `s-` string in a comment about the suggestion label.

### EXT-TGT-13

Match a JSX opening tag whose name does not start with `s-` and is not a fragment, or an attribute `class`, `className`, or `style`, or a `<style` tag.

Failing:

```tsx
<div className="offer">Add gift wrap</div>
```

Passing:

```tsx
<s-text>Add gift wrap</s-text>
```

False positives: a component the file defines that wraps `s-*` tags. The check sees the wrapper, not the tags it returns. Also a `style` key inside a plain object that is not JSX.

### EXT-PRE-01

Match an import from `react`, `react-dom`, or `@shopify/ui-extensions-react`, or a call `reactExtension(`.

Failing:

```tsx
import { render } from "react-dom";
```

Passing:

```tsx
import { render } from "preact";
```

False positives: the word `react` in a comment or in a locale string. A type-only import is still a match, which is the point.

### EXT-CMP-02

Match an `s-button` whose text child, or `accessibilityLabel`, is `OK`, `Submit`, `Yes`, or `Click here`, in any case, as the whole label.

Failing:

```tsx
<s-button>OK</s-button>
```

Passing:

```tsx
<s-button>Add gift wrap</s-button>
```

False positives: `translate("ok")` where the key is not the buyer string. The check should run on locale values as well as JSX text. A product named "OK" is a false positive if it is the whole button label.

### EXT-CMP-03

Match an `s-button` whose `onClick` is an inline `async` function, or a function declared `async` in the same file, and which has no `loading` attribute.

Failing:

```tsx
<s-button onClick={async () => { await save(); }}>Save note</s-button>
```

Passing:

```tsx
<s-button loading={saving} onClick={save}>Save note</s-button>
```

False positives: an async handler that only reads a ref and does not wait on a network call. The check cannot see that. A `loading` value that is always false still passes the text check.

### EXT-CMP-06

Match an `s-button`, `s-link`, or `s-clickable` nested inside an `s-clickable`.

Failing:

```tsx
<s-clickable><s-button>Details</s-button></s-clickable>
```

Passing:

```tsx
<s-clickable><s-text>Details</s-text></s-clickable>
```

False positives: the inner control is rendered by a child function in another file. The scanner does not follow it.

### EXT-CMP-07

Match an `s-modal` nested inside an `s-modal`.

Failing:

```tsx
<s-modal id="outer" heading="Edit"><s-modal id="inner" heading="Confirm"></s-modal></s-modal>
```

Passing: two `s-modal` elements that are siblings.

False positives: a modal component defined inside another function that is not nested in the markup.

### EXT-CMP-08

Match an `s-scroll-box` nested inside an `s-scroll-box`.

Failing:

```tsx
<s-scroll-box><s-scroll-box>Rows</s-scroll-box></s-scroll-box>
```

Passing: one `s-scroll-box`.

False positives: the same as EXT-CMP-07. Sibling scroll boxes are fine.

### EXT-CMP-12

Match an `s-tooltip` whose `id` is not referenced by an `interestFor` in the same file, or an `interestFor` that names no tooltip id in the file.

Failing:

```tsx
<s-icon type="info"></s-icon>
<s-tooltip id="tip">Ships in two days</s-tooltip>
```

Passing:

```tsx
<s-icon type="info" interestFor="tip"></s-icon>
<s-tooltip id="tip">Ships in two days</s-tooltip>
```

False positives: the trigger and the tooltip live in different files. The check is per file.

### EXT-CMP-18

Match an `s-image` or `s-product-thumbnail` with no `alt` attribute.

Failing:

```tsx
<s-image src="https://cdn.example/gift.png"></s-image>
```

Passing:

```tsx
<s-image src="https://cdn.example/gift.png" alt="Gift wrap"></s-image>
```

False positives: `alt=""` on a decorative image is a pass for this check and still fails the "say what it is for" review. An `alt` passed through a spread is invisible to the scanner.

### EXT-FRM-01

Match `s-text-field`, `s-text-area`, `s-email-field`, `s-number-field`, `s-phone-field`, `s-password-field`, `s-money-field`, `s-url-field`, `s-date-field`, `s-select`, `s-checkbox`, or `s-switch` with no `label` and no `accessibilityLabel`.

Failing:

```tsx
<s-text-field name="note"></s-text-field>
```

Passing:

```tsx
<s-text-field label="Delivery note" name="note"></s-text-field>
```

False positives: a label rendered as a sibling `s-text` that the component does not know about. Shopify's own example treats a missing `label` as the failure, so the sibling text is not a pass.

### EXT-FRM-06

Match an `s-form` that contains more than one `s-button` with `type="submit"`.

Failing:

```tsx
<s-form>
  <s-button type="submit">Save</s-button>
  <s-button type="submit">Save and close</s-button>
</s-form>
```

Passing:

```tsx
<s-form>
  <s-button type="submit">Save</s-button>
  <s-button type="button">Cancel</s-button>
</s-form>
```

False positives: a submit button in a nested form that the scanner's parent tracking gets wrong. Two forms in one file are separate.

### EXT-FDB-01

Match an `s-spinner` with no `accessibilityLabel` and no `s-text` sibling.

Failing:

```tsx
<s-spinner></s-spinner>
```

Passing:

```tsx
<s-spinner accessibilityLabel="Loading points"></s-spinner>
```

False positives: the naming text is in a parent, not a sibling. A button with `loading` is not this check.

### EXT-BJ-02

Match `buyerJourney.intercept` or `useBuyerJourneyIntercept` in extension source when the extension's `shopify.extension.toml` has no `block_progress` assignment.

Failing: the call is present and the toml capability block never sets `block_progress`.

Passing: the toml contains `block_progress = true`, or the code does not call intercept.

False positives: the call is in a comment, or the toml sets the flag in a second extension in the same app. The check has to use the toml beside the file. A deprecated call that is still the right temporary path will pass the lint and fail EXT-BJ-01 in review.

### EXT-CPY-01

Match JSX text that contains a letter, or a literal `label`, `heading`, `accessibilityLabel`, `placeholder`, `error`, or button child that is a quoted string with a letter. Also match a locale JSON value that contains an HTML tag.

Failing:

```tsx
<s-button>Save note</s-button>
```

```json
{ "save": "Save <b>note</b>" }
```

Passing:

```tsx
<s-button>{translate("saveNote")}</s-button>
```

```json
{ "saveNote": "Save note" }
```

False positives: a single character, a number, or a proper name that is data rather than chrome. The POS check for literal human text has the same limit. Brand names in code will flag, and that flag is useful.

### EXT-ACC-01

Match an `s-scroll-box` with no `accessibilityLabel`.

Failing:

```tsx
<s-scroll-box maxBlockSize="200px">Rows</s-scroll-box>
```

Passing:

```tsx
<s-scroll-box maxBlockSize="200px" accessibilityLabel="Past orders">Rows</s-scroll-box>
```

False positives: none likely, beyond a label passed by spread.

### EXT-ACC-02

Match an `s-clickable` whose children are only `s-icon` or `s-image`, and which has no `accessibilityLabel`.

Failing:

```tsx
<s-clickable><s-icon type="info"></s-icon></s-clickable>
```

Passing:

```tsx
<s-clickable accessibilityLabel="Shipping details"><s-icon type="info"></s-icon></s-clickable>
```

False positives: the clickable wraps an image that has `alt`. The check can treat an `alt` on the child image as the name. If it does not, labelled images flag.

### CAC-PAG-01

Match a file whose target is `customer-account.page.render` or `customer-account.order.page.render` and whose outermost rendered tag is not `s-page`.

Failing:

```tsx
export default function () {
  return <s-stack><s-text>Subscriptions</s-text></s-stack>;
}
```

Passing:

```tsx
export default function () {
  return <s-page heading="Subscriptions"><s-text>Active plans</s-text></s-page>;
}
```

False positives: the page tag is returned from a child component in another file. A fragment whose only child is `s-page` should pass. A file that renders nothing while `order` is undefined should not fail.

## Which admin copy rules fit buyer-facing copy

Buyers are customers. They are not merchants in the admin. The rule fits when a reviewer can apply the same test to a checkout or customer account string. It does not fit when the rule names the admin, a merchant task, or a control these surfaces do not have.

These fit, with the audience read as the buyer:

VOI-02, VOI-04, VOI-05, VOI-07, VOI-09, VOI-10, VOI-11, VOI-12, VOI-13, CON-01, CON-02, CON-03, CON-04, CON-05, CON-07, CON-09, CON-10, GRM-01, GRM-02, GRM-03, GRM-04, GRM-05, GRM-06, GRM-07, GRM-08, GRM-10, GRM-11, GRM-12, GRM-13, GRM-14, GRM-15, GRM-16, GRM-17, GRM-23, GRM-24, GRM-25, GRM-26, GRM-28, WRD-01, WRD-02, WRD-03, WRD-04, WRD-05, WRD-06, ACT-09, ACT-14, TAB-15, FRM-14, FRM-16, ERR-15, ERR-16, TRU-03.

Notes on that list:

- VOI-10 still bans "successfully". The customer account toast page's own example says "Submitted successfully". The example is not the rule. See the disagreements.
- GRM-28 fits, and it is mandatory here. The formatter is `i18n` or the three `Intl` constructors. The US-English patterns in GRM-18, GRM-19, GRM-20, and GRM-22 are the English copy, not the way to format a live value.
- WRD-07 fits customer account toasts (past tense, name the object). Checkout has no toast, so WRD-07 has nothing to check there.
- CON-06 fits only when the buyer has a choice. It does not fit a block that must stop checkout until a legal field is filled.

These do not fit:

- VOI-01. Admin voice. The buyer surface needs a merchant-to-customer voice. See EXT-CPY-06.
- VOI-03. Encouragement fights a short checkout. Customer account UX allows a personal moment. It does not ask the app to cheer.
- VOI-06. Written for merchants ("you need at least 10 products").
- VOI-08. Written for everyday merchant tasks and icon-only shortcuts. These surfaces pair icons with text.
- CON-08. Avoid links. Checkout and customer accounts use `s-link` for policies, orders, and modals.
- GRM-09. Avoid question marks. Thank you surveys and "why we need this" are questions on purpose.
- GRM-18, GRM-19, GRM-20, GRM-21, GRM-22. Hand-formatted numbers, dates, times, and "$10,000 USD". These surfaces format through `i18n`. The localize tutorial's currency examples are `$9.99` and `9,99`, not a code after the amount.
- GRM-27. Name the app, then say "we". Buyer UI does not name the app.
- WRD-08. Error-toast wording tied to the admin rule that almost never uses an error toast.
- WRD-09, WRD-10, WRD-11. Admin search field, placeholder, and "no results" line. These surfaces have no index search.
- WRD-12 through WRD-20. Filters, chips, sort, and saved views.
- WRD-21, WRD-22, WRD-25. Two empty states and a filtered empty state. Order-status blocks render nothing instead of an empty card.
- WRD-23. "Add your first product" is a merchant empty state. A customer account full page can invite an action. Checkout should not.
- TRU-10. Merchant-facing feature announcements with "Remind me later".

POS copy rules, for the same comparison: POS-CPY-01, POS-CPY-02, POS-CPY-04, POS-CPY-05, POS-CPY-06, and POS-CPY-07 fit the mechanism. POS-CPY-08 does not, because its locale order starts at the POS app locale. POS-CPY-11 does not, because it is the POS staff voice.

## Copy checklist

Yes means pass. Twelve questions.

1. Does every heading, button, and menu label say what will happen, in sentence case, with no "OK", "Submit", or "Click here"?
2. Does the screen sound like the merchant talking to their customer, with no app name, logo, or "supported by"?
3. Is there one primary action, and is it the next thing the buyer actually needs?
4. Does every personal field say why it is asked, and is every optional field marked optional?
5. Is a price the buyer will pay shown beside the control that adds it, with that control off until they opt in?
6. Does every error say what went wrong and how to fix it, and does an error they must act on sit in a banner rather than a toast?
7. Does a confirmation name the thing that changed, in the past tense, without "successfully"?
8. Is it free of the app selling itself, a countdown, or a promised outcome?
9. Does every buyer string come from a locale file, with a default locale and every plural form that locale needs?
10. Are numbers, dates, and prices formatted with `i18n` or the three allowed `Intl` constructors?
11. Does the announcement, if there is one, fit the bar, with anything longer opened in a modal?
12. Does it still read with a long name, with one item, and with many items?

## Design checklist

Yes means pass. Ten questions.

1. Does `validate` pass for every file with its exact target and API version 2026-10, and is every tag one that target allows?
2. Is every element an `s-*` component, with no HTML and no CSS?
3. Is the extension Preact, with no React import and no `reactExtension`?
4. Does every field have a label, every image an `alt`, and every spinner and scroll box an accessible name?
5. Does every network call have a loading state, a timeout, and a visible failure, and does a checkout call the buyer is waiting on return in under one second?
6. If the extension can block checkout, is that a validation function, or a deprecated intercept that declares `block_progress` and explains the block?
7. On a phone, in guest checkout, and in Shop Pay, does the layout still make sense, including when shipping is absent?
8. Is the Brotli-quality-11 bundle 64 KB or smaller, or 128 KB or smaller for a customer account full page?
9. Does an order-status block render nothing when it has nothing to show, and does it wait until `shopify.order.value` exists?
10. Has it been looked at in a dev store checkout or customer account, not only in a code review?

## Where the surfaces disagree

Checkout and customer account:

- Checkout can block progress. Customer accounts cannot. Their capability list has no `block_progress`.
- Checkout has no toast. Customer accounts do. Customer account UX says not to put an error in a toast because it disappears. The Toast API page says you may surface an error toast, shows `isError: true`, and then says not to rely on a toast when the customer must act. The UX page is the stricter rule. The API page is the one with the code sample. Inferred: a toast may report a failure nobody has to act on, and a failure with a next step goes in a banner. The two pages do not say that in one place.
- Checkout information, shipping, and payment targets are Plus-only. Customer account pages are not in that limit.
- Checkout targets allow 56 components, plus `s-announcement` only on the thank-you announcement target. Address targets allow none. Customer account targets allow all 60, including on a menu item.
- A full-page customer account bundle may be 128 KB. Every other extension on these surfaces, including checkout, is 64 KB.
- Customer account order-status blocks render nothing when empty. Checkout field UX asks you to show the field when it is relevant, not to vanish a failed save.
- Customer account UX specifies a 12-column grid and the 375, 750, and 1000 dp breakpoints. The checkout UX pages do not.

Checkout and customer account against admin rules:

- VOI-01 and the content guide tell you to sound like the Shopify admin and to talk to merchants. EXT-CPY-06 says the opposite for these screens: sound like the merchant, and do not show the app.
- GRM-27 says to name the app and then say "we". Buyer UI does not name the app.
- CON-08 says to avoid links. These surfaces use links, and CON-09 (do not say "click here") still applies.
- ERR-04 bans error toasts. Checkout has no toast, so the ban is moot. Customer account UX agrees with the ban. The Toast API sample does not.
- EMP empty-state rules want a heading, a reason, and an action. Order-status inline targets want `null`.
- GRM-18 through GRM-22 format numbers, dates, times, and currency by hand in US English. These surfaces must use `i18n`. POS-CPY-08's locale order starts at the POS app. Here it starts at the customer locale.
- Admin layout, tables, filters, save bar, and onboarding do not exist on these surfaces.
- The toast example "Submitted successfully" disagrees with VOI-10. Treat the example as an example.

Checkout against itself:

- The navigation target's best practices say to call `buyerJourney.intercept()` to stop the buyer. The Buyer Journey API page says that call is deprecated and to use a validation function. EXT-BJ-01 follows the API caution.
- App Store best practice 18 gives one second as the network budget. The checkout performance page does not give a number.

Built for Shopify, opened at https://shopify.dev/docs/apps/launch/built-for-shopify/requirements: section 2.3 is checkout speed for carrier-rate fetching, not for UI extension layout. Section 5.14.4 says a subscription app must use customer account UI extensions so buyers can view and manage subscriptions. That is an app-type requirement, not a component rule. It is real for subscription apps and out of scope for a generic extension checklist.

## Named, but a different surface

Opened because the checkout UX index links them. Not turned into candidates.

- Payment customization UX and delivery customization UX are admin pages for Shopify Functions (`api_type: functions` on the page). https://shopify.dev/docs/apps/build/checkout/payments/ux-for-payments and https://shopify.dev/docs/apps/build/checkout/delivery-shipping/delivery-options/ux-for-delivery-options
- Post-purchase product offers and post-purchase subscriptions are a beta extension with their own components, including `TextBlock` and a post-purchase `Select`. They are not `s-*` checkout UI. Limits stated there: at most three offers, accept and decline both available, costs shown, header and footer not editable. https://shopify.dev/docs/apps/build/checkout/product-offers/ux-for-post-purchase-product-offers
- App Store 5.8 is that post-purchase surface (accept and decline, max 3, same title, price, and image, redirect back to the order confirmation).
- App Store 5.2.14 and 5.2.15 are payments apps: only three named targets, and no decorative banners, logos, or graphics.
- App Store 1.1.2 says use Shopify checkout. It is not a UI extension layout rule.

## Counts

115 candidates. 19 lint, 93 review, 3 measure.

| Prefix | Count | Lint |
| --- | --- | --- |
| EXT-TGT | 14 | 3 |
| EXT-PRE | 3 | 1 |
| EXT-CMP | 20 | 7 |
| EXT-FRM | 13 | 2 |
| EXT-FDB | 10 | 1 |
| EXT-BJ | 8 | 1 |
| EXT-CPY | 12 | 1 |
| EXT-PRF | 6 | 0 |
| EXT-PRV | 8 | 0 |
| EXT-ACC | 8 | 2 |
| CAC-PAG | 4 | 1 |
| CAC-ACT | 3 | 0 |
| CAC-ORD | 6 | 0 |

Measure: EXT-FRM-11, EXT-PRF-01, EXT-PRF-02.

## What I could not verify

- The Polaris merchant-to-customer page and the Polaris accessibility foundations page. Both URLs redirected to https://shopify.dev/docs/api/polaris. Checkout and customer account UX still link to the old URLs. Any rule that would have come only from those pages is absent.
- Whether customer account performance matches the checkout performance page's module-scope and signal advice. Not copied across.
- Whether the customer account sheet's action slots have the same button caps as checkout. The checkout page states them. The customer account page does not.
- A contrast ratio. The web components page says contrast is built in. It gives no number.
- Built for Shopify as a review of a checkout-only or customer-account-only app, beyond the subscription and carrier-rate sections above.
- How Shopify measures the one-second network budget (first byte, full response, or time until interactive). The best-practice page says "under one second" and does not define the clock.
