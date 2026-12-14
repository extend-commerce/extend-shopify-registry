# Extension components rules

Rules for the s-* components and for making the extension usable without a pointer.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## EXT-CMP-01

- Check: review
- Surfaces: checkout, customer-account
- Rule: Use one primary button in a given context. Supporting actions are secondary.
- Reason: Two primary buttons make the next step unclear. Pay and Continue already own the primary style in checkout.
- Source: [Button](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/button)

## EXT-CMP-02

- Check: lint
- Surfaces: checkout, customer-account
- Rule: Button text names the action. It is not OK, Submit, Yes or Click here.
- Reason: Those words do not say what will happen. The button page asks for the action by name.
- Source: [Button](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/button)

## EXT-CMP-03

- Check: lint
- Surfaces: checkout, customer-account
- Rule: A button whose handler does async work sets loading while that work runs.
- Reason: Without loading, the buyer clicks again. A second click starts a second change.
- Source: [Button](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/button)

## EXT-CMP-04

- Check: review
- Surfaces: checkout, customer-account
- Rule: A destructive button uses tone critical, and it sits apart from the safe actions.
- Reason: A delete that looks like Save gets pressed by mistake.
- Source: [Button](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/button)

## EXT-CMP-05

- Check: review
- Surfaces: checkout, customer-account
- Rule: A link navigates. A button changes state. An external URL opens with target _blank. Link text names the destination.
- Reason: A button that only navigates, or a link that says Click here, hides where the buyer is going.
- Source: [Link](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/link)

## EXT-CMP-06

- Check: lint
- Surfaces: checkout, customer-account
- Rule: Do not put a button or a link inside s-clickable.
- Reason: Two actions in one press. The buyer cannot tell which one ran.
- Source: [Clickable](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/clickable)

## EXT-CMP-07

- Check: lint
- Surfaces: checkout, customer-account
- Rule: Do not open a modal from inside a modal.
- Reason: A second modal has nowhere to sit. The first one is still open.
- Source: [Modal](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/modal)

## EXT-CMP-08

- Check: lint
- Surfaces: checkout, customer-account
- Rule: Do not put a scroll box inside a scroll box.
- Reason: Nested scrolling traps the pointer. The buyer cannot tell which box moves.
- Source: [Scroll box](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/layout-and-structure/scroll-box)

## EXT-CMP-09

- Check: review
- Surfaces: checkout, customer-account
- Rule: A modal has a heading, one clear primary action and a way to leave.
- Reason: A modal without a title or a close path traps the buyer.
- Source: [Modal](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/modal)

## EXT-CMP-10

- Check: review
- Surfaces: checkout
- Rule: Use modal size small for a short confirm and base for a form.
- Reason: A form in a small modal scrolls inside the dialog. A one-line confirm does not need the larger size.
- Source: [Modal](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/modal)

## EXT-CMP-11

- Check: review
- Surfaces: checkout, customer-account
- Rule: Do not put an error or a required step only in a tooltip or a popover. Those close without a decision.
- Reason: The buyer can dismiss the only copy of the error and never see the required step.
- Source: [Tooltip](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/tooltip)

## EXT-CMP-12

- Check: lint
- Surfaces: checkout, customer-account
- Rule: Tie a tooltip to its trigger with interestFor and a matching id.
- Reason: Without the pair, the tooltip is not attached to the control it explains.
- Source: [Tooltip](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/tooltip)

## EXT-CMP-13

- Check: review
- Surfaces: checkout
- Rule: Use a sheet for a consent decision. On checkout, the primary-action slot holds at most two buttons and secondary-actions holds one.
- Reason: The checkout sheet page states those slot caps. A third button is clipped.
- Source: [Sheet](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/sheet)

## EXT-CMP-14

- Check: review
- Surfaces: checkout, customer-account
- Rule: A badge is a short status word beside the thing it describes. It is not tappable. One word is the aim. Two words stay in sentence case.
- Reason: A badge is a label, not a button. A sentence in a badge does not fit.
- Source: [Badge](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/feedback-and-status-indicators/badge)

## EXT-CMP-15

- Check: review
- Surfaces: checkout, customer-account
- Rule: Announcement copy fits the bar. Longer copy is a short teaser that opens a modal. Content past the expanded height is cut off, with no scroll.
- Reason: The bar does not scroll. Copy past the height is simply gone.
- Source: [Announcement bar](https://shopify.dev/docs/apps/build/checkout/thank-you-order-status/ux-for-announcement-bar)

## EXT-CMP-16

- Check: review
- Surfaces: checkout, customer-account
- Rule: A section has a visible heading, or an accessibilityLabel when a visible heading would be wrong.
- Reason: A section with neither has no name for the group of fields inside it.
- Source: [Section](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/layout-and-structure/section)

## EXT-CMP-17

- Check: review
- Surfaces: checkout, customer-account
- Rule: An icon that carries meaning sits with text. The same action uses the same icon everywhere.
- Reason: An icon alone does not say the action. A different icon for the same action looks like a different action.
- Source: [Icon](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/media-and-visuals/icon)

## EXT-CMP-18

- Check: lint
- Surfaces: checkout, customer-account
- Rule: An image has alt text that says what the image is for. Decorative marks use s-icon, not an image.
- Reason: An image with no alt is invisible to assistive tech. A decorative image should not be an image at all.
- Source: [Image](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/media-and-visuals/image)

## EXT-CMP-19

- Check: review
- Surfaces: customer-account
- Rule: A customer account button group puts one button in primary-action and the rest in secondary-actions.
- Reason: The group has those two slots. A second primary button does not belong in the primary slot.
- Source: [Button group](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/actions/button-group)

## EXT-CMP-20

- Check: review
- Surfaces: customer-account
- Rule: A full-page menu sits at the upper right. Labels start with a verb in sentence case, and the risky action is not the first item.
- Reason: The page menu is the overflow. The first item is the one a customer hits by mistake.
- Source: [Menu](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/actions/menu)

## EXT-CMP-21

- Check: lint
- Surfaces: checkout, customer-account
- Rule: An icon name is one of the names in the icon list. This holds for s-icon type, and for the icon of s-badge, s-text-field and s-number-field.
- Reason: A name outside the list draws no icon, and the buyer sees an empty space where the mark should be.
- Source: [Icon](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/media-and-visuals/icon)

## EXT-ACC-01

- Check: lint
- Surfaces: checkout, customer-account
- Rule: A scroll box has an accessibilityLabel that says what scrolls.
- Reason: A scroll region with no name is just a box to assistive tech.
- Source: [Scroll box](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/layout-and-structure/scroll-box)

## EXT-ACC-02

- Check: lint
- Surfaces: checkout, customer-account
- Rule: An s-clickable whose content has no visible text has an accessibilityLabel.
- Reason: A clickable icon with no name has no accessible name.
- Source: [Clickable](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/clickable)

## EXT-ACC-03

- Check: review
- Surfaces: checkout, customer-account
- Rule: A payment icon has an accessibilityLabel.
- Reason: The mark is the payment method's name. Without a label, the method is an unnamed image.
- Source: [Payment icon](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/media-and-visuals/payment-icon)

## EXT-ACC-04

- Check: review
- Surfaces: checkout, customer-account
- Rule: Heading levels step through s-heading. Do not skip a level to get a size.
- Reason: A skipped level breaks the outline. Size is not a reason to skip.
- Source: [Using web components](https://shopify.dev/docs/api/polaris/using-polaris-web-components)

## EXT-ACC-05

- Check: review
- Surfaces: checkout, customer-account
- Rule: The extension can be completed with a keyboard. Platform components supply the semantics and the contrast. Do not rebuild a control to change that.
- Reason: A hand-built control drops the keyboard behaviour and the contrast the platform already provides.
- Source: [Using web components](https://shopify.dev/docs/api/polaris/using-polaris-web-components)

## EXT-ACC-06

- Check: review
- Surfaces: checkout, customer-account
- Rule: On touch devices, do not hide something the buyer needs inside a hover tooltip.
- Reason: A phone has no hover. The buyer never sees the only copy of that instruction.
- Source: [Tooltip](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/overlays/tooltip)

## EXT-ACC-07

- Check: review
- Surfaces: customer-account
- Rule: A customer account page is laid out on a 12-column grid. Below the 1000 dp breakpoint the content is one column. An order-status-like split is 7 columns and 5.
- Reason: Customer account UX states that grid. A custom column count fights the page.
- Source: [Customer account UX](https://shopify.dev/docs/apps/build/customer-accounts/ux)

## EXT-ACC-08

- Check: review
- Surfaces: checkout
- Rule: Try checkout on a phone, on desktop, as a guest and in Shop Pay, with ship and pickup and with a digital cart.
- Reason: Targets move between guest checkout and Shop Pay. A layout that only fits one of them fails the other.
- Source: [Checkout UX](https://shopify.dev/docs/apps/build/checkout/ux-for-checkout)
