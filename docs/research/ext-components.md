# Checkout and customer account UI components at 2026-10, and whether a browser gallery can preview them

Research for Polish phase three. Checked 2026-12-15 against `@shopify/ui-extensions` 2026.10.3 (installed in this worktree) and the live docs at `latest`, which report `api_version: 2026-10`.

## Answer

Checkout UI extensions and customer account UI extensions at API version 2026-10 are Preact plus Polaris `s-*` web components, reading a global `shopify` object. React and `reactExtension` stopped being the recommended style at 2025-10.

The package has **38 current checkout targets** (36 that render UI, 2 that return data and render nothing) and **26 deprecated `Checkout::` aliases**. The [checkout targets page](https://shopify.dev/docs/api/checkout-ui-extensions/latest/targets) lists 31 of the current ones. It leaves out the two public chat targets and five targets the package marks `@private`. Customer account has **24 current targets**. The [customer account targets page](https://shopify.dev/docs/api/customer-account-ui-extensions/latest/targets) lists 23 and leaves out `customer-account.profile.payment.render-after`, which the package marks `@experimental`.

Checkout has **63 `s-*` tags**. Customer account has those 63 plus **6** of its own (`s-avatar`, `s-button-group`, `s-customer-account-action`, `s-image-group`, `s-menu`, `s-page`), 69 in total. For the 63 shared tags, the string-literal props, events and slots in the two surfaces' `.d.ts` files match. What differs by target is which of those tags the target is allowed to render. Most targets allow the whole set. Chat targets allow only `s-chat`. Gift card and payment-method detail targets drop `s-image` and `s-banner`. `s-announcement` is allowed on the thank-you announcement target and on every customer account target, and not on the other checkout targets.

A browser gallery cannot faithfully preview either surface by loading Shopify's public component script. `https://cdn.shopify.com/shopifycloud/polaris-2.js` (919,721 bytes, hash prefix `6e07695b`) registers 49 of the 69 tags and draws them in the admin look. The other 20, including `s-announcement`, `s-phone-field`, `s-payment-icon`, `s-chat`, `s-customer-account-action` and `s-image-group`, are `undefined`. The component pages on shopify.dev do not load that script. Their examples are PNG screenshots. The honest preview is `shopify app dev`, then the preview link in the Dev Console, which opens the real checkout or customer account.

**Recommendation.** Do not build a gallery preview on `polaris-2.js` and call it checkout or customer account. Use the CLI dev preview as the picture of record. An in-gallery drawing is only worth it if it is labelled approximate, the same way the POS preview is.

## Evidence

### 1. Targets

Sources for the strings and the allowed-component unions: `node_modules/@shopify/ui-extensions/build/ts/surfaces/checkout/extension-targets.d.ts` and `.../customer-account/extension-targets.d.ts`. Sources for the screen, static or block, and who places the target: the targets pages above, plus the checkout and customer account index pages. The package comments say "static" or "block". They do not say how many copies one extension may register.

**Who places a target.** Static targets sit in a fixed slot. Shopify places them. A merchant cannot move them. Block targets render where the merchant puts them in the [checkout and accounts editor](https://help.shopify.com/en/manual/checkout-settings/customize-checkout-configurations/checkout-editor). Runnable targets render no UI. Full-page customer account targets are pages: a merchant can add `customer-account.page.render` to the customer account menu, and cannot add `customer-account.order.page.render` to that menu ([customer account index](https://shopify.dev/docs/api/customer-account-ui-extensions/latest)).

**How many.** The types do not declare a maximum. Both index pages say a merchant can add up to three extensions to the same block location. A `shopify.extension.toml` can list several targets, and each target must point at its own module file. A cart-line-item target is one extension that mounts on every line. I did not find a sentence that says one extension may register the same target string only once. That limit is unverified.

Checkout UI extensions on the information, shipping and payment steps are available only to Shopify Plus stores ([checkout index](https://shopify.dev/docs/api/checkout-ui-extensions/latest)).

#### Checkout, current names

"Components" is the second type argument of `RenderExtension` in `extension-targets.d.ts`, checked against the `import "../components/..."` lines in `surfaces/checkout/targets/<target>.d.ts`. Those two agree for every current target. `AnyCheckoutComponent` is every name in `SUPPORTED_COMPONENTS` except `Announcement` (`surfaces/checkout/shared.d.ts`). That is 62 tags. `AnyThankYouComponent` is all 63.

| Target | Screen | Kind | Who places it | Components | Package vs docs |
| --- | --- | --- | --- | --- | --- |
| `purchase.checkout.block.render` | Checkout, any supported slot | block | merchant | 62, no `s-announcement` | both |
| `purchase.thank-you.block.render` | Thank you | block | merchant | 62, no `s-announcement` | both |
| `purchase.checkout.actions.render-before` | Checkout, above the step's action button | static | Shopify | 62 | both |
| `purchase.checkout.header.render-after` | Checkout, under the header | static | Shopify | 62 | both |
| `purchase.checkout.footer.render-after` | Checkout, under the footer | static | Shopify | 62 | both |
| `purchase.checkout.contact.render-after` | Checkout, after the contact form | static | Shopify | 62 | both |
| `purchase.checkout.delivery-address.render-before` | Checkout, between the address heading and the form | static | Shopify | 62 | both |
| `purchase.checkout.delivery-address.render-after` | Checkout, after the address form | static | Shopify | 62 | both |
| `purchase.checkout.shipping-option-list.render-before` | Checkout, between the shipping heading and the options | static | Shopify | 62 | both |
| `purchase.checkout.shipping-option-list.render-after` | Checkout, after the shipping options | static | Shopify | 62 | both |
| `purchase.checkout.shipping-option-item.render-after` | Checkout, after each shipping option's details | static | Shopify | 62 | both |
| `purchase.checkout.shipping-option-item.details.render` | Checkout, under each shipping option | static | Shopify | 62 | both |
| `purchase.checkout.pickup-location-list.render-before` | Checkout, before local pickup locations | static | Shopify | 62 | both |
| `purchase.checkout.pickup-location-list.render-after` | Checkout, after local pickup locations | static | Shopify | 62 | both |
| `purchase.checkout.pickup-location-option-item.render-after` | Checkout, after each local pickup location | static | Shopify | 62 | both |
| `purchase.checkout.pickup-point-list.render-before` | Checkout, before carrier pickup points | static | Shopify | 62 | both |
| `purchase.checkout.pickup-point-list.render-after` | Checkout, after carrier pickup points | static | Shopify | 62 | both |
| `purchase.checkout.cart-line-item.render-after` | Checkout order summary, under each line | static | Shopify | 62 | both |
| `purchase.checkout.cart-line-list.render-after` | Checkout order summary, after the lines | static | Shopify | 62 | both |
| `purchase.checkout.reductions.render-before` | Checkout order summary, before the discount form | static | Shopify | 62 | both |
| `purchase.checkout.reductions.render-after` | Checkout order summary, after the discount form | static | Shopify | 62 | both |
| `purchase.checkout.payment-method-list.render-before` | Checkout, between the payment heading and the methods | static | Shopify | 62 | both |
| `purchase.checkout.payment-method-list.render-after` | Checkout, after the payment methods | static | Shopify | 62 | both |
| `purchase.thank-you.header.render-after` | Thank you, under the header | static | Shopify | 62 | both |
| `purchase.thank-you.footer.render-after` | Thank you, under the footer | static | Shopify | 62 | both |
| `purchase.thank-you.cart-line-item.render-after` | Thank you, under each line | static | Shopify | 62 | both |
| `purchase.thank-you.cart-line-list.render-after` | Thank you, after the lines | static | Shopify | 62 | both |
| `purchase.thank-you.customer-information.render-after` | Thank you, under the customer information | static | Shopify | 62 | both |
| `purchase.thank-you.announcement.render` | Thank you, dismissable announcement | static | Shopify | all 63, including `s-announcement` | both |
| `purchase.checkout.chat.render` | Checkout, overlay in the bottom right | static | Shopify | `s-chat` only | package only. The targets page does not list it. The JSDoc is not `@private`. |
| `purchase.thank-you.chat.render` | Thank you, overlay in the bottom right | static | Shopify | `s-chat` only | package only. Same as the checkout chat target. |
| `purchase.address-autocomplete.suggest` | Address field, while the buyer types | runnable, no UI | n/a | none | both |
| `purchase.address-autocomplete.format-suggestion` | Address field, after the buyer picks a suggestion | runnable, no UI | n/a | none | both |
| `purchase.cart-line-item.line-components.render` | Checkout, under each bundle line, replacing the default bundle contents | static | Shopify | 62 | package only, `@private` |
| `purchase.checkout.gift-card.render` | Checkout, gift card fields after the buyer chooses to use a gift card | static | Shopify | 60: no `s-announcement`, `s-image` or `s-banner` | package only, `@private` |
| `purchase.checkout.payment-option-item.details.render` | Checkout, fields for the selected payment method | static | Shopify | 60, same exclusion | package only, `@private` |
| `purchase.checkout.payment-option-item.hosted-fields.render-after` | Checkout, after a card's hosted fields | static | Shopify | 62 | package only, `@private`. Its deprecated alias `Checkout::PaymentMethod::HostedFields::RenderAfter` uses `AnyCheckoutComponentExcept<'Image' \| 'Banner'>`, so the alias is stricter than the current target. |
| `purchase.checkout.payment-option-item.action-required.render` | Checkout, modal for a custom onsite payment method | static | Shopify | 62 | package only, `@private` |

#### Checkout, deprecated aliases

Every one of these is `@deprecated` and `@private` in `extension-targets.d.ts`. The targets page does not list them. Each comment names the current target to use instead, except `Checkout::CustomerInformation::RenderAfter`, whose comment points at `purchase.thank-you.customer-information.render-after` or `customer-account.order-status.customer-information.render-after`. There is no current checkout target for that old slot.

`Checkout::Actions::RenderBefore`, `Checkout::CartLines::RenderAfter`, `Checkout::CartLineDetails::RenderAfter`, `Checkout::CartLineDetails::RenderLineComponents`, `Checkout::Contact::RenderAfter`, `Checkout::CustomerInformation::RenderAfter`, `Checkout::DeliveryAddress::RenderBefore`, `Checkout::Dynamic::Render`, `Checkout::ThankYou::Dynamic::Render`, `Checkout::ThankYou::CartLineDetails::RenderAfter`, `Checkout::ThankYou::CartLines::RenderAfter`, `Checkout::ThankYou::CustomerInformation::RenderAfter`, `Checkout::GiftCard::Render`, `Checkout::PaymentMethod::Render`, `Checkout::PaymentMethod::HostedFields::RenderAfter`, `Checkout::PaymentMethod::RenderRequiredAction`, `Checkout::Reductions::RenderBefore`, `Checkout::Reductions::RenderAfter`, `Checkout::ShippingMethods::RenderBefore`, `Checkout::ShippingMethods::RenderAfter`, `Checkout::PickupLocations::RenderBefore`, `Checkout::PickupLocations::RenderAfter`, `Checkout::ShippingMethodDetails::RenderAfter`, `Checkout::ShippingMethodDetails::RenderExpanded`, `Checkout::PickupPoints::RenderBefore`, `Checkout::PickupPoints::RenderAfter`.

Header, footer, chat, announcement, the payment-method list, the pickup-location option item, and both address-autocomplete targets have no `Checkout::` alias.

#### Customer account

All 24 target files import all 69 components. `AllowedComponentsForRenderExtension` is `StandardComponents` for every one of them (`surfaces/customer-account/components/StandardComponents.d.ts`): every checkout component, including `Announcement`, plus `Avatar`, `ButtonGroup`, `CustomerAccountAction`, `ImageGroup`, `Menu` and `Page`. So every customer account target allows the same 69 tags, including `s-announcement`, `s-page` and `s-customer-account-action`. The docs call order-index, order-status and profile blocks "block" targets and call the two page targets "full page". The other targets are static. The package comment on `customer-account.order-status.block.render` says "dynamic extension target", which is the older name for block.

| Target | Screen | Kind | Who places it | Package vs docs |
| --- | --- | --- | --- | --- |
| `customer-account.page.render` | New customer account page, not tied to an order | full page | merchant adds it to the menu | both |
| `customer-account.order.page.render` | New page tied to one order | full page | not added to the menu | both |
| `customer-account.order-index.block.render` | Order index | block | merchant | both |
| `customer-account.order-status.block.render` | Order status | block | merchant | both |
| `customer-account.profile.block.render` | Profile, including B2B | block | merchant | both |
| `customer-account.order-index.announcement.render` | Order index, dismissable announcement | static | Shopify | both |
| `customer-account.order-status.announcement.render` | Order status, dismissable announcement | static | Shopify | both |
| `customer-account.profile.announcement.render` | Profile, dismissable announcement | static | Shopify | both |
| `customer-account.order.action.menu-item.render` | Order action button on the order index and order status | static | Shopify | both |
| `customer-account.order.action.render` | Modal opened by that button | static | Shopify | both |
| `customer-account.order-status.cart-line-item.render-after` | Order status, under each line | static | Shopify | both |
| `customer-account.order-status.cart-line-list.render-after` | Order status, after the lines | static | Shopify | both |
| `customer-account.order-status.customer-information.render-after` | Order status, under the customer information | static | Shopify | both |
| `customer-account.order-status.fulfillment-details.render-after` | Order status, after fulfillment details | static | Shopify | both |
| `customer-account.order-status.unfulfilled-items.render-after` | Order status, after unfulfilled items | static | Shopify | both |
| `customer-account.order-status.payment-details.render-after` | Order status, after payment details | static | Shopify | both |
| `customer-account.order-status.return-details.render-after` | Order status, after return details | static | Shopify | both |
| `customer-account.profile.addresses.render-after` | Profile addresses. Hidden for B2B customers | static | Shopify | both |
| `customer-account.profile.company-details.render-after` | Profile, B2B company details | static | Shopify | both |
| `customer-account.profile.company-location-addresses.render-after` | Profile, B2B location addresses | static | Shopify | both |
| `customer-account.profile.company-location-payment.render-after` | Profile, B2B location payment | static | Shopify | both |
| `customer-account.profile.company-location-staff.render-after` | Profile, B2B location staff | static | Shopify | both |
| `customer-account.footer.render-after` | Footer of every customer account page | static | Shopify | both |
| `customer-account.profile.payment.render-after` | Profile payment | static | Shopify | package only. The JSDoc is `@experimental` and the target has no description. The targets page does not list it. |

One type bug in the package: `customer-account.order-status.customer-information.render-after` is typed as `OrderStatusApi` and `StandardApi` of `customer-account.order-status.cart-line-list.render-after`, not of itself (`extension-targets.d.ts`, the `customer-information` member).

### 2. Tags

Tag names come from `declare const tagName = "s-..."` in each file under `surfaces/checkout/components/` and `surfaces/customer-account/components/`, ignoring `components.d.ts` and `components-shared.d.ts`. The checkout list is also the array `SUPPORTED_COMPONENTS` in `surfaces/checkout/shared.d.ts` (63 names). Customer account adds the six names in `StandardComponents`.

**Shared (63), on both surfaces, with the same enum props, events and slots:** `s-abbreviation`, `s-announcement`, `s-badge`, `s-banner`, `s-box`, `s-button`, `s-chat`, `s-checkbox`, `s-chip`, `s-choice`, `s-choice-list`, `s-clickable`, `s-clickable-chip`, `s-clipboard-item`, `s-consent-checkbox`, `s-consent-phone-field`, `s-date-field`, `s-date-picker`, `s-details`, `s-divider`, `s-drop-zone`, `s-email-field`, `s-form`, `s-grid`, `s-grid-item`, `s-heading`, `s-icon`, `s-image`, `s-link`, `s-list-item`, `s-map`, `s-map-marker`, `s-modal`, `s-money-field`, `s-number-field`, `s-option`, `s-ordered-list`, `s-paragraph`, `s-password-field`, `s-payment-icon`, `s-phone-field`, `s-popover`, `s-press-button`, `s-product-thumbnail`, `s-progress`, `s-qr-code`, `s-query-container`, `s-scroll-box`, `s-section`, `s-select`, `s-sheet`, `s-skeleton-paragraph`, `s-spinner`, `s-stack`, `s-summary`, `s-switch`, `s-text`, `s-text-area`, `s-text-field`, `s-time`, `s-tooltip`, `s-unordered-list`, `s-url-field`.

**Customer account only:** `s-avatar`, `s-button-group`, `s-customer-account-action`, `s-image-group`, `s-menu`, `s-page`.

**Checkout only:** none.

**Docs index vs the package.** The [checkout web components index](https://shopify.dev/docs/api/checkout-ui-extensions/latest/web-components) and the [customer account web components index](https://shopify.dev/docs/api/customer-account-ui-extensions/latest/web-components) do not give `s-choice`, `s-option`, `s-grid-item`, `s-list-item`, `s-map-marker` or `s-summary` their own page. Those tags are in the package and are imported by the targets. The customer account index also omits `s-chat`, `s-consent-checkbox` and `s-consent-phone-field`, which the customer account package does ship. The checkout index lists those three.

**Where a target narrows the set.** See the table in section 1. The only targets that do not allow the surface's full set are the checkout ones: chat allows `s-chat` only, gift card and payment-method details drop `s-image` and `s-banner`, and every checkout target except `purchase.thank-you.announcement.render` drops `s-announcement`.

### 3. Props, slots and events

Read with the TypeScript checker against each component's `*ElementProps`, `*ElementEvents`, `*Events` and `*ElementSlots` (or `*Slots`) interfaces. For the 63 shared tags the two surfaces produced the same result, so the tables below are one copy.

**How to extract this for a drift test.**

1. Tag: the string on `declare const tagName = "s-..."` in `node_modules/@shopify/ui-extensions/build/ts/surfaces/<checkout|customer-account>/components/<Name>.d.ts`. Skip `components.d.ts` and `components-shared.d.ts`. `s-page` and the other customer-account-only tags use `['s-page']:` in `HTMLElementTagNameMap` instead of `tagName`.
2. Allowed tags for a target: the `import "../components/<Name>.d.ts"` lines in `surfaces/<surface>/targets/<target>.d.ts`, and the component type argument of `RenderExtension` in `extension-targets.d.ts`. Check both. They agree for current targets. They disagree for the deprecated hosted-fields alias (section 1).
3. Enum props: the string-literal constituents of each property on the exported `*ElementProps` interface. Template-literal types (`${number}px`, `@container${string}`, `section-${string} ...`) are part of the union and have to be kept as patterns, not expanded.
4. Events: property names on `*ElementEvents` are the DOM event names (`click`, `change`, `input`). Property names on `*Events` are the Preact callback props (`onClick`, `onChange`). The element also exposes the lowercase DOM handler (`onclick`). `s-chat` is the exception the checker misses if you only look at a resolved `Pick`: `ChatEvents` is `Pick<ChatProps$1, 'onReady'>` and `ChatElementEvents` has `ready` (`components/Chat.d.ts`). `s-avatar` names these backwards: `AvatarElementEvents` has `onLoad` and `onError`, and `AvatarEvents` has `load` and `error` (`customer-account/components/Avatar.d.ts`).
5. Slots: property names on `*ElementSlots`. A child opts in with the `slot` attribute (`slot="primary-action"`).

**Commands.** `command` and `commandFor` are props, not events. `commandFor` is the `id` of the element to control. `command` is `--auto`, `--show`, `--hide`, `--toggle`, or `--copy` (`components-shared.d.ts`, `InteractionProps`). On `s-button`, `s-link` and `s-clickable` the narrowed union keeps all five, including `--copy`. On `s-checkbox`, `s-consent-checkbox`, `s-switch` and `s-map-marker` the union stops at `--toggle`. When `commandFor` and `href` are both set, `commandFor` wins and the link does not navigate (same file).

**Shared layout unions, not repeated in the tables.** `s-box`, `s-stack`, `s-grid`, `s-grid-item`, `s-scroll-box` and `s-clickable` share these. The single-value spacing scale, from `paddingBlockEnd` on `s-stack`, is `''`, `small-500`, `small-400`, `small-300`, `small-200`, `small-100`, `small`, `base`, `large`, `large-100`, `large-200`, `large-300`, `large-400`, `large-500`, `none`, plus `` `@container${string}` ``. `padding` and `gap` are the cartesian product of that scale (`padding` is 41,370 literals). `borderWidth` and `borderStyle` are 780 literals. `border` is 35. `borderRadius` is 2,800. Block and inline sizes are `auto` or `0` or `` `${number}px` `` or `` `${number}%` ``, plus the container template on the layout tags. A drift test should compare the scale and the template arms. Snapshotting the cartesian product will thrash on every keyword added.

`accessibilityRole` on `s-stack` is `none`, `main`, `header`, `footer`, `section`, `aside`, `navigation`, `ordered-list`, `list-item`, `list-item-separator`, `unordered-list`, `separator`, `status`, `alert`, `generic`. `s-box`, `s-grid`, `s-grid-item` and `s-scroll-box` add `presentation`.

`autocomplete` on the fields is a long closed list plus `` `section-${string} <token>` `` templates, with `shipping` and `billing` prefixes. Counts of closed literals: text field and text area 92, phone field and consent phone field 122, select 284, email field 17, date field 23, url field 23, number field 11, money field the six amount tokens, password field the eight password tokens. The patterns are in each field's `ElementProps`. Do not paste them into a lint list by hand.

`s-icon` `type` is `''` plus 75 names (`Icon.d.ts`, `type?: '' | ReducedIconTypes`). The same 75 are the `icon` prop on `s-badge`, `s-text-field` and `s-number-field`. `s-payment-icon` `type` is 638 names plus `AnyString`, so the type does not actually close the set (`PaymentIcon.d.ts`).

#### Actions

| Tag | Enum props | Slots | DOM events | Preact callbacks |
| --- | --- | --- | --- | --- |
| `s-button` | `variant` auto, primary, secondary. `tone` auto, neutral, critical. `type` submit, button. `target` auto, `_blank`. `inlineSize` auto, fill, fit-content. `command` all five | — | `click` | `onClick` |
| `s-clickable` | `type` submit, button. `target` auto, `_blank`. `background` base, subdued, transparent. `command` all five. Plus the layout unions | — | `click`, `blur`, `focus` | `onClick`, `onBlur`, `onFocus` |
| `s-clickable-chip` | none closed | `graphic` | `click`, `remove`, `afterhide` | `onClick`, `onRemove`, `onAfterHide` |
| `s-clipboard-item` | none closed | — | `copy`, `copyerror` | `onCopy`, `onCopyError` |
| `s-link` | `tone` auto, neutral. `target` auto, `_blank`. `command` all five | — | `click` | `onClick` |
| `s-press-button` | `inlineSize` auto, fill, fit-content | — | `click`, `blur`, `focus` | `onClick`, `onBlur`, `onFocus` |
| `s-button-group` | none closed | `primary-action`, `secondary-actions` | — | — |
| `s-customer-account-action` | none. `heading` is a required string | `primary-action`, `secondary-actions` | — | — |
| `s-menu` | none. `accessibilityLabel` is a string | — | — | — |

`s-button-group`, `s-customer-account-action` and `s-menu` are customer account only.

#### Feedback

| Tag | Enum props | Slots | DOM events | Preact callbacks |
| --- | --- | --- | --- | --- |
| `s-announcement` | none closed | — | `toggle`, `aftertoggle`, `dismiss` | `onToggle`, `onAfterToggle`, `onDismiss` |
| `s-badge` | `tone` auto, neutral, critical. `size` small-100, small, base. `color` base, subdued. `iconPosition` start, end. `icon` is the icon list | — | — | — |
| `s-banner` | `tone` auto, info, success, warning, critical | — | `dismiss`, `afterhide` | `onDismiss`, `onAfterHide` |
| `s-progress` | `tone` auto, critical | — | — | — |
| `s-spinner` | `size` small-100, small, base, large, large-100 | — | — | — |

#### Forms

| Tag | Enum props beyond autocomplete | Slots | DOM events | Preact callbacks |
| --- | --- | --- | --- | --- |
| `s-checkbox` | `command` without `--copy` | `label` | `change` | `onChange` |
| `s-choice-list` | `variant` auto, grid, list, inline, block. `labelAccessibilityVisibility` visible, exclusive | — | `change` | `onChange` |
| `s-choice` | none closed | `details`, `secondaryContent`, `selectedContent` | — | — |
| `s-consent-checkbox` | `command` without `--copy` | — | `change` | `onChange` |
| `s-consent-phone-field` | same as `s-phone-field` | `accessory` | `blur`, `change`, `focus`, `input` | `onBlur`, `onChange`, `onFocus`, `onInput` |
| `s-date-field` | `labelAccessibilityVisibility` is not narrowed here | — | those four, plus `invalid`, `viewChange` | `onInvalid`, `onViewChange` as well |
| `s-date-picker` | `type` single, multiple, range | — | `blur`, `change`, `focus`, `input`, `viewChange` | matching `on*` |
| `s-drop-zone` | none closed | — | `change`, `input`, `droprejected` | `onChange`, `onInput`, `onDropRejected` |
| `s-email-field` | `labelAccessibilityVisibility` visible, exclusive | `accessory` | the four field events | matching `on*` |
| `s-form` | none closed | — | `submit` | `onSubmit` |
| `s-money-field` | `labelAccessibilityVisibility` visible, exclusive | — | the four field events | matching `on*` |
| `s-number-field` | `controls` auto, none, stepper. `inputMode` decimal, numeric. `icon` the icon list. `tone` and `size` as `s-icon` | `accessory` | the four field events | matching `on*` |
| `s-option` | none closed | — | — | — |
| `s-password-field` | `labelAccessibilityVisibility` visible, exclusive | `accessory` | the four field events | matching `on*` |
| `s-phone-field` | `type` `''` or `mobile`. `labelAccessibilityVisibility` visible, exclusive | `accessory` | the four field events | matching `on*` |
| `s-select` | none beyond autocomplete | — | `blur`, `change`, `focus` | `onBlur`, `onChange`, `onFocus` |
| `s-switch` | `command` without `--copy` | — | `change` | `onChange` |
| `s-text-area` | `labelAccessibilityVisibility` visible, exclusive | — | the four field events | matching `on*` |
| `s-text-field` | `tone` auto, neutral, info, success, warning, critical, custom. `size` small-200, small-100, small, base, large, large-100. `icon` the icon list. `labelAccessibilityVisibility` visible, exclusive | `accessory` | the four field events | matching `on*` |
| `s-url-field` | `labelAccessibilityVisibility` visible, exclusive | `accessory` | the four field events | matching `on*` |

The four field events are `blur`, `change`, `focus`, `input`.

#### Layout

| Tag | Enum props that are not the shared layout unions | Slots | Events |
| --- | --- | --- | --- |
| `s-box` | `position` absolute, relative. `background` base, subdued, transparent. `overflow` hidden, visible. `display` auto, none | — | — |
| `s-divider` | `direction` inline, block | — | — |
| `s-grid` | alignment keywords start, end, normal, stretch, center, baseline, and the space-* values, plus `''` and the container template. `background` as box. `borderColor` `''`, base | — | — |
| `s-grid-item` | `gridColumn` and `gridRow`: `auto` or `` `span ${number}` ``. `borderColor` `''`, base | — | — |
| `s-query-container` | none closed | — | — |
| `s-scroll-box` | `overflow` auto, hidden, and the four pairs of those two. `borderColor` `''`, base | — | — |
| `s-section` | `padding` base, none | — | — |
| `s-stack` | `direction` inline, block, plus the container template. `background` as box. `overflow` hidden, visible. Alignment keywords without the leading `''` and without `baseline` | — | — |
| `s-page` | `inlineSize` base, large. `heading` and `subheading` are strings | `breadcrumb-actions`, `primary-action`, `secondary-actions` | — |

`s-page` is customer account only.

#### Media

| Tag | Enum props | Slots | DOM events | Preact callbacks |
| --- | --- | --- | --- | --- |
| `s-icon` | `type` `''` plus 75 names. `tone` auto, neutral, info, success, warning, critical, custom. `size` small-200, small-100, small, base, large, large-100 | — | — | — |
| `s-image` | `loading` eager, lazy. `objectFit` contain, cover. `inlineSize` auto, fill. `accessibilityRole` none, presentation, img | — | — | — |
| `s-image-group` | none. `totalItems` is a number | — | — | — |
| `s-map` | size unions only | — | `click`, `dblclick`, `boundschange`, `viewchange` | `onClick`, `onDblClick`, `onBoundsChange`, `onViewChange` |
| `s-map-marker` | `command` without `--copy` | `graphic` | `click` | `onClick` |
| `s-payment-icon` | `type` 638 names plus `AnyString` | — | — | — |
| `s-product-thumbnail` | `size` small-100, small, base | — | — | — |
| `s-qr-code` | `size` base, fill. `border` base, none | — | `error` | `onError` |
| `s-avatar` | `size` small-200, small, base, large, large-200 | — | the file names these `onLoad` and `onError` on `AvatarElementEvents` | the file names these `load` and `error` on `AvatarEvents` |

`s-image-group` and `s-avatar` are customer account only.

#### Overlays

| Tag | Enum props | Slots | DOM events | Preact callbacks |
| --- | --- | --- | --- | --- |
| `s-modal` | `size` small-100, small, base, large, large-100, max. `padding` base, none | `primary-action`, `secondary-actions` | `show`, `aftershow`, `hide`, `afterhide` | matching `on*` |
| `s-popover` | size unions, without the container template | — | `show`, `hide` | `onShow`, `onHide` |
| `s-sheet` | none closed | `primary-action`, `secondary-actions` | `show`, `aftershow`, `hide`, `afterhide` | matching `on*` |
| `s-tooltip` | none closed | — | — | — |
| `s-chat` | `blockSize` and `inlineSize` narrowed to `` `${number}px` `` or `'0'` | — | `ready` | `onReady` (via `Pick`, see the extraction note). The element also has `contentWindow.postMessage` |

#### Typography

| Tag | Enum props | Slots | Events |
| --- | --- | --- | --- |
| `s-abbreviation` | none. `title` is a string | — | — |
| `s-chip` | none | `graphic` | — |
| `s-details` | `toggleTransition` auto, none | — | `toggle`, `aftertoggle` and `onToggle`, `onAfterToggle` |
| `s-heading` | `accessibilityRole` heading, none, presentation | — | — |
| `s-list-item` | none | — | — |
| `s-ordered-list` | none | — | — |
| `s-unordered-list` | none | — | — |
| `s-paragraph` | `color` base, subdued. `tone` as `s-text`. `type` small, paragraph. `textAlign` auto, start, end, center. `dir` `''`, auto, ltr, rtl. `accessibilityVisibility` hidden, visible, exclusive | — | — |
| `s-skeleton-paragraph` | none | — | — |
| `s-summary` | none | — | — |
| `s-text` | `color` base, subdued. `tone` auto, neutral, info, success, warning, critical, custom. `type` small, strong, generic, address, redundant, mark, emphasis, offset. `dir` `''`, auto, ltr, rtl. `display` auto, none. `accessibilityVisibility` hidden, visible, exclusive | — | — |
| `s-time` | none | — | — |

### 4. APIs a template needs

Checkout APIs are on `shopify` for targets that include `StandardApi` (`surfaces/checkout/api/standard/standard.d.ts`) and, on checkout-step targets, `CheckoutApi` (`api/checkout/checkout.d.ts`). Thank-you targets get `OrderConfirmationApi` (`orderConfirmation`) instead of `CheckoutApi`, so they do not get the `apply*` writes. Customer account APIs are `StandardApi` in `surfaces/customer-account/api/standard-api/standard-api.d.ts`, plus `OrderStatusApi` on order-status targets. The published `ShopifyGlobal` in both `globals.d.ts` files only types `extend` and `reload`. The properties below are what the docs tell you to read off `shopify`, and what `shopify app dev` puts in the generated `shopify.d.ts` ([upgrade guide](https://shopify.dev/docs/apps/build/checkout/migrate-to-web-components)).

Capabilities that are checked in `shopify.extension.toml` are the keys under `[extensions.capabilities]`. The runtime mirror is `shopify.extension.capabilities`, a signal of `Capability` (`build/ts/shared.d.ts`): `api_access`, `network_access`, `block_progress`, `collect_buyer_consent.sms_marketing`, `collect_buyer_consent.customer_privacy`, `iframe.sources`. Customer account re-exports that same union. The [checkout capabilities page](https://shopify.dev/docs/apps/build/checkout/capabilities) documents `api_access`, `network_access`, `block_progress` and `collect_buyer_consent`. The [customer account capabilities page](https://shopify.dev/docs/apps/build/customer-accounts/capabilities) documents the same set without `block_progress`. Neither page mentions `iframe.sources`. How that one is written in the toml is unverified.

| API | Checkout | Customer account | Toml capability |
| --- | --- | --- | --- |
| `buyerJourney.intercept` | `StandardApi.buyerJourney`. The method is deprecated in the type, in favour of a validation function. Blocking needs the capability, and the merchant can still disallow it. `extension.capabilities` then omits `block_progress`. | Not on `StandardApi`. | `block_progress = true` on checkout only. |
| `buyerJourney.completed`, `.steps`, `.activeStep` | Signals on the same object. Step handles: `cart`, `checkout`, `information`, `shipping`, `payment`, `review`, `thank-you`, `unknown`. | Not on `StandardApi`. | none |
| `lines`, `applyCartLinesChange` | `lines` is a signal on `StandardApi`. The write is `CheckoutApi.applyCartLinesChange`, so thank-you targets can read lines and cannot change them. Change types are `addCartLine`, `removeCartLine`, `updateCartLine`. | Order status has `lines` as a signal. No write method. | none. Gated at runtime by `instructions.lines`. |
| `attributes`, `applyAttributeChange` | Read on `StandardApi`. Write on `CheckoutApi`. The write is deprecated in the type, which says to use cart metafields. | Order status can read `attributes`. No write method. | none |
| `note`, `applyNoteChange` | Read on `StandardApi`. Write on `CheckoutApi` (`updateNote`, `removeNote`). | Order status can read `note`. No write method. | none |
| `appMetafields`, `applyMetafieldChange` | Read the metafields requested in the toml from `StandardApi.appMetafields`. Write cart metafields with `CheckoutApi.applyMetafieldChange`. Thank-you targets can read and cannot write, which matches the [checkout index](https://shopify.dev/docs/api/checkout-ui-extensions/latest). | Order status can read `appMetafields`. Writes go through the Customer Account API, not `applyMetafieldChange`. | `[[extensions.metafields]]` (namespace, key, and in 2026-10 an optional `owner_type`). Not a capability flag. |
| `discountCodes`, `discountAllocations`, `applyDiscountCodeChange` | Read on `StandardApi`. Write (`addDiscountCode`, `removeDiscountCode`) on `CheckoutApi`. | Order status can read both. No write method. | none |
| `appliedGiftCards`, `applyGiftCardChange` | Read on `StandardApi`. Write (`addGiftCard`, `removeGiftCard`) on `CheckoutApi`. Not gated by a cart instruction. | Order status can read `appliedGiftCards`. No write method. | none |
| `shippingAddress`, `applyShippingAddressChange` | Optional signal on `StandardApi`. Optional write on `CheckoutApi`. | Order status has an optional read signal. No write method. | Not a capability. The type says it needs [protected customer data](https://shopify.dev/docs/apps/launch/protected-customer-data) access, which is an app review, not a toml key. |
| `billingAddress` | Optional signal on `StandardApi`. | Optional read on order status. | protected customer data, same as shipping |
| `buyerIdentity` | Optional on `StandardApi`. Email and phone need a higher access level than the customer id (the comment says level 2 vs level 1). | Order status has optional `buyerIdentity`. Other targets have `authenticatedAccount` (customer id and purchasing company), which is not optional. | protected customer data for the checkout fields |
| `settings` | Signal of the toml `[extensions.settings]` values. Up to 20 fields. Types: `boolean`, `single_line_text_field`, `multi_line_text_field`, `number_integer`, `number_decimal`, `date`, `date_time`, `variant_reference`. | Same. | the settings table, not a capability |
| `storage` | `get`, `set`, `delete`, `clear` style methods on `StandardApi.storage`. The comment says it lasts for the checkout session and is cleared when the buyer starts a new checkout. | Same method shape. The comment says it is `localStorage`, shared across that extension's targets, and persistence is not guaranteed. | none |
| `sessionToken.get()` | Both `SessionToken` interfaces. Returns `Promise<string>`. | Same. | none. Calling your own backend also needs `network_access`. |
| `query` | `StandardApi.query(query, { variables, version })` for the Storefront API. Also `fetch` to the `shopify:storefront` protocol. | Same method. The type comment names the `api_access` capability. | `api_access = true` |
| Customer Account GraphQL | Not in the checkout types. | `fetch('shopify://customer-account/api/2026-10/graphql.json')`. The [Customer Account API page](https://shopify.dev/docs/api/customer-account-ui-extensions/latest/target-apis/account-apis/customer-account-api) says authentication is automatic and no capability is required. | none |
| `navigation` | No navigation object. `buyerJourney.steps[].to` is a `shopify:` URL. | The [customer account index](https://shopify.dev/docs/api/customer-account-ui-extensions/latest) says `shopify.navigation.navigate()`. The package instead declares a global `navigation` (`customer-account/globals.d.ts`) with `navigate`, `currentEntry` (full-page only, per the comment), `updateCurrentEntry`, and `currententrychange`. `ShopifyGlobal` in that file does not include `navigation`. | none |
| `i18n`, `localization` | `i18n.translate`, `formatNumber`, `formatCurrency`, `formatDate`. `translate` reads `locales/*.json` only. `localization` is language, country, currency, timezone, market, extension language. | Same method names on `I18n`. `localization` on the customer account `StandardApi` is language, extension language and country. Order status adds currency, timezone and market. | none |
| `toast` | No `toast` anywhere under `surfaces/checkout`. | `toast.show(content)` returns a promise of `{ hide }` (`api/shared.d.ts`). | none |
| `network_access` | External `fetch`. The capabilities page says publishing also needs the access turned on in the Dev Dashboard. | Same. | `network_access = true` |
| `collect_buyer_consent` | `applyTrackingConsentChange`. Reading `customerPrivacy` does not need it. | Same. | `[extensions.capabilities.collect_buyer_consent]` with `customer_privacy` and `sms_marketing` |

Target-only fields, from the small API files: a cart line adds `target` (the line). A shipping option item adds `target`, `isTargetSelected`, `renderMode`, `overlay`. A shipping option list adds `target` and `deliverySelectionGroups`. A payment option item adds `applyPaymentMethodAttributesChange` and `paymentMethodAttributes`. Pickup lists add `isLocationFormVisible`. A gift card target adds `applyRedeemableChange` on `RedeemableApi`. Order actions add `orderId` and, on the modal, `close()`. Company location targets add `locationId`. Fulfillment and return targets add `fulfillmentId` and `returnId`.

`import '@shopify/ui-extensions/preact'` is what connects the signals to Preact. The module calls `shopify.setSignals(Signal)` with the class from `@preact/signals` (`build/esm/preact.mjs`). Each API signal is a `SubscribableSignalLike`: `.value` and `.subscribe(fn)`. `.current` and `.destroy()` are deprecated (`surfaces/checkout/shared.d.ts`). The preact entry also still exports hooks such as `useCartLines` and `useApi`. The hook file says that since 2025-10 you do not need `useApi`, because the object is on `shopify`.

### 5. How the code is written

**Current style.** A default export that renders Preact into `document.body`, and an `import '@shopify/ui-extensions/preact'` so the signals connect. From the package README and the [checkout index](https://shopify.dev/docs/api/checkout-ui-extensions/latest):

```tsx
import '@shopify/ui-extensions/preact';
import {render} from 'preact';

export default function extension() {
  render(<Extension />, document.body);
}

function Extension() {
  return <s-text>{shopify.cost.subtotalAmount.value.amount}</s-text>;
}
```

The customer account examples on the index omit the side-effect import and still call `render(<Extension />, document.body)`. Strings go through `shopify.i18n.translate` and live in `locales/en.default.json` ([Localization API](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/target-apis/platform-apis/localization-api)). The default file is the fallback when the buyer's language has no match.

**Toml.** Both indexes show `type = "ui_extension"`, `api_version = "2026-10"`, and one `[[extensions.targeting]]` per target with `target` and `module`. Block targets may set `default_placement`. Checkout `name` is 5 to 30 characters and `handle` is at most 50, letters, digits and hyphens. Customer account `name` is 5 to 50 and `handle` is at most 100 and may include underscores. `uid` is written by the CLI. Do not hand-write an empty one.

**Scaffolds, from the docs, not from a CLI run.** The checkout index says `shopify app generate extension --template checkout_ui` creates the toml and a `Checkout.jsx`. The [start building](https://shopify.dev/docs/apps/build/checkout/start-building) page instead uses `shopify app generate extension --name my-extension` and then choosing **Checkout UI**. Customer account uses the same command and then **Customer account UI** ([start building for customer accounts](https://shopify.dev/docs/apps/build/customer-accounts/start-building)). `shopify app dev` generates `shopify.d.ts` and serves the preview. Press `p` for the Dev Console and open the preview link. The upgrade guide's extension `package.json` is `preact`, `@preact/signals` and `@shopify/ui-extensions`, and its `tsconfig.json` sets `jsxImportSource` to `preact` and includes `./src` and `./shopify.d.ts`. I did not run the CLI, so the exact file tree beyond those names is unverified.

**Old React style, for a lint to ban.** From the [upgrade guide](https://shopify.dev/docs/apps/build/checkout/migrate-to-web-components). The dependencies were `react`, `@shopify/ui-extensions-react` and `react-reconciler`. The entry was `reactExtension('purchase.checkout.block.render', () => <Extension />)` imported from `@shopify/ui-extensions-react/checkout`, with PascalCase components (`Button`, `TextField`, `InlineStack`, `Checkbox`) and `useApi()`. The JavaScript form imported `extension` from `@shopify/ui-extensions/checkout` and called `root.createComponent`. A lint can ban imports from `@shopify/ui-extensions-react`, the `@shopify/ui-extensions/checkout` entry, `reactExtension(`, and `root.createComponent`.

**Bundle size.** Both index pages say the same sentence: the compiled bundle cannot exceed 64 KB, or 128 KB for full-page customer account extensions, and Shopify enforces that at deploy. The pages do not say whether the number is gzipped or minified. That measurement is unverified.

### 6. Preview

I downloaded `https://cdn.shopify.com/shopifycloud/polaris-2.js` (919,721 bytes, the file starts with the hash `6e07695b`). I ran it in jsdom and called `customElements.get` for all 69 tags.

**Defined (49):** `s-avatar`, `s-badge`, `s-banner`, `s-box`, `s-button`, `s-button-group`, `s-checkbox`, `s-chip`, `s-choice`, `s-choice-list`, `s-clickable`, `s-clickable-chip`, `s-date-field`, `s-date-picker`, `s-divider`, `s-drop-zone`, `s-email-field`, `s-grid`, `s-grid-item`, `s-heading`, `s-icon`, `s-image`, `s-link`, `s-list-item`, `s-menu`, `s-modal`, `s-money-field`, `s-number-field`, `s-option`, `s-ordered-list`, `s-page`, `s-paragraph`, `s-password-field`, `s-popover`, `s-press-button`, `s-progress`, `s-query-container`, `s-scroll-box`, `s-section`, `s-select`, `s-spinner`, `s-stack`, `s-switch`, `s-text`, `s-text-area`, `s-text-field`, `s-tooltip`, `s-unordered-list`, `s-url-field`.

**Undefined (20):** `s-abbreviation`, `s-announcement`, `s-chat`, `s-clipboard-item`, `s-consent-checkbox`, `s-consent-phone-field`, `s-customer-account-action`, `s-details`, `s-form`, `s-image-group`, `s-map`, `s-map-marker`, `s-payment-icon`, `s-phone-field`, `s-product-thumbnail`, `s-qr-code`, `s-sheet`, `s-skeleton-paragraph`, `s-summary`, `s-time`.

The [checkout button page](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/button) HTML does not reference `polaris-2.js` or `polaris.js`. Its examples are PNG screenshots, for example `button-default-BNP27v3f.png` on the markdown page. The customer account button page is the same shape. So those pages are not a live `s-*` preview, and there is no script there we are allowed to reuse just because the page loads it. I did not find a separate public checkout or customer-account component script. Checkout extensions also run in a Web Worker, not in the page DOM ([checkout index](https://shopify.dev/docs/api/checkout-ui-extensions/latest)), so a custom element in the parent page is not the runtime even when the tag name matches.

The other honest ways to see the UI are the ones the docs already name: `shopify app dev`, the Dev Console preview link, and the checkout and accounts editor, including `?placement-reference=` for block targets ([checkout targets](https://shopify.dev/docs/api/checkout-ui-extensions/latest/targets)). That needs a dev store, and checkout on the information, shipping and payment steps needs Plus. `@shopify/ui-extensions-tester` is named for unit tests from API version 2026-04. I did not run it. It does not draw the UI.

**Recommendation.** Treat `shopify app dev` as the preview. Do not load `polaris-2.js` in the gallery for these surfaces. It misses 20 tags and draws the other 49 in the admin look. If the gallery needs a picture before someone opens a dev store, draw it ourselves and label it approximate, and keep the CLI preview as the check that matters.

## Not verified

- I did not run `shopify app generate extension` or `shopify app dev`, so the scaffold's exact filenames, beyond `Checkout.jsx`, `shopify.extension.toml` and the generated `shopify.d.ts` named in the docs, are unverified.
- I did not measure a real bundle, so I cannot say whether Shopify's 64 KB and 128 KB limits are raw, minified or gzipped.
- I did not confirm that registering the same target twice in one toml is rejected.
- I did not find the toml key for `iframe.sources`, which is in the `Capability` union and on neither capabilities page.
- I did not run `@shopify/ui-extensions-tester`, and I did not open a dev-store checkout. The jsdom check shows which tags `polaris-2.js` registers. It does not show how checkout paints them.
- Whether the customer account docs' `shopify.navigation` and the package's global `navigation` are the same object at runtime. The generated `shopify.d.ts` is the place that would say, and I did not generate one.

## Open questions

1. Should the gallery refuse an in-browser preview for these two surfaces and only show code, copy and a "open the Dev Console preview" step? That is the honest option. An approximate drawing is a second project, and `polaris-2.js` is the wrong base for it.
2. Should Polish pin both surfaces to 2026-10, the version these types and the `latest` docs report?
3. Should the private and experimental targets (`purchase.checkout.chat.render`, the gift card and payment-method targets, `customer-account.profile.payment.render-after`) be in the lint's target list, or only the 31 and 23 the docs pages list?
4. The customer-information target is typed against the cart-line-list target's API. Should a template for that target ignore the type argument and use the APIs the docs page describes?
