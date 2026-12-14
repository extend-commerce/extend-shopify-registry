# Errors rules

Rules for errors, banners, toasts and other feedback.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## ERR-01

- Check: review
- Rule: Pick the alert type by source: banner for page or section messages, inline for fields and list items, toast for short success confirmations.
- Reason: Shopify's alerts guidelines say so. Read the source for the original wording.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## ERR-02

- Check: review
- Rule: Put an error as close to the problem as possible. Errors for a card, section or modal go near the top of that element.
- Reason: Shopify's alerts guidelines say so. Read the source for the original wording.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## ERR-03

- Check: review
- Rule: Errors are red, tell the merchant what happened, and offer a way forward.
- Reason: Built for Shopify requirement 4.2.4. Apps are rejected for breaking it.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## ERR-04

- Check: review
- Rule: Never show an error that disappears on its own. Do not use a toast for an error, except persistent ones like lost connection.
- Reason: Built for Shopify requirement 4.2.4. Apps are rejected for breaking it.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## ERR-05

- Check: review
- Rule: A form error appears under the related field, not at the top of the page.
- Reason: Built for Shopify requirement 4.2.4. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## ERR-06

- Check: review
- Rule: Do not use a modal for error messages unless the modal itself has the error.
- Reason: Shopify's alerts guidelines say so. Read the source for the original wording.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## ERR-07

- Check: review
- Rule: Use a critical (red) banner only for problems that block the task. Include troubleshooting steps and a way to get support.
- Reason: Shopify's alerts guidelines say so. Read the source for the original wording.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## ERR-08

- Check: review
- Rule: Warning banners are yellow, used on purpose, and have a clear next step.
- Reason: Shopify's alerts guidelines say so. Read the source for the original wording.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts), [Banner component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/banner)

## ERR-09

- Check: review
- Rule: Info banners are blue and low priority. Dismissible unless the merchant must act, and a dismissed banner does not return in the same session.
- Reason: Shopify's alerts guidelines say so. Read the source for the original wording.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## ERR-10

- Check: review
- Rule: Success banners (green) are only for delayed or persistent results, or ones with a CTA. Otherwise use a toast.
- Reason: Shopify's alerts guidelines say so. Read the source for the original wording.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## ERR-11

- Check: review
- Rule: Toasts: top centre, non-critical, confirm one action, three words or fewer.
- Reason: Shopify's alerts guidelines say so. Read the source for the original wording.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## ERR-12

- Check: review
- Rule: Do not stack two or more banners close together on a page or in one card.
- Reason: Built for Shopify requirement 4.3.4. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [Banner component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/banner)

## ERR-13

- Check: review
- Rule: One banner carries one message or one required action. Keep it short. Include a CTA on info, warning and critical banners.
- Reason: Shopify's banner component documentation says so. Read the source for the original wording.
- Source: [Banner component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/banner)

## ERR-14

- Check: review
- Rule: In lists, flag exceptions with a badge that pairs colour with an icon and leads with what went wrong.
- Reason: Shopify's alerts guidelines say so. Read the source for the original wording.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## ERR-17

- Check: review
- Rule: Say what is wrong and how to fix it, with the exact value or limit when you can.
- Reason: Shopify's voice and tone guidelines say so. Read the source for the original wording.
- Source: [Voice and tone guidelines](https://shopify.dev/docs/apps/design/content/voice-and-tone)

## ERR-18

- Check: review
- Rule: For serious problems, say the business impact plainly, apologise within reason if at fault, and give steps. If there is no fix, say so and say what you are doing.
- Reason: Shopify's voice and tone guidelines say so. Read the source for the original wording.
- Source: [Voice and tone guidelines](https://shopify.dev/docs/apps/design/content/voice-and-tone)

## ERR-19

- Check: review
- Rule: Do not ask merchants to "just trust" a problem is fine. Give data or context.
- Reason: Shopify's voice and tone guidelines say so. Read the source for the original wording.
- Source: [Voice and tone guidelines](https://shopify.dev/docs/apps/design/content/voice-and-tone)

## ERR-20

- Check: review
- Rule: Where possible, fix the problem for the merchant automatically.
- Reason: Shopify's voice and tone guidelines say so. Read the source for the original wording.
- Source: [Voice and tone guidelines](https://shopify.dev/docs/apps/design/content/voice-and-tone)

## POS-FDB-01

- Check: review
- Surfaces: pos
- Rule: Show one banner at a time, and rank banners by importance.
- Reason: Shopify's Banner page says so. Read the source for the original wording. Stricter than admin rule ERR-12.
- Source: [Banner](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/banner)

## POS-FDB-02

- Check: review
- Surfaces: pos
- Rule: Pick the banner tone by meaning: critical for an error that needs action now, warning for an important notice, success for a confirmation, info for general information.
- Reason: Shopify's Banner page says so. Read the source for the original wording.
- Source: [Banner](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/banner)

## POS-FDB-03

- Check: review
- Surfaces: pos
- Rule: Keep a banner heading brief. When staff must act, put the action in the primary-action slot.
- Reason: Shopify's Banner page says so. Read the source for the original wording.
- Source: [Banner](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/banner)

## POS-FDB-04

- Check: review
- Surfaces: pos
- Rule: Use a banner for a message that stays. Use a toast for a brief one.
- Reason: Shopify's Banner and Toast API pages say so. Read the sources for the original wording.
- Source: [Banner](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/banner), [Toast API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/toast-api)

## POS-FDB-05

- Check: review
- Surfaces: pos
- Rule: Keep a toast brief and plain text, with no links, formatting or buttons. Use it for important feedback only, and never show several at once: queue them or space them out.
- Reason: Shopify's Toast API page says so. Read the source for the original wording.
- Source: [Toast API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/toast-api)

## POS-FDB-06

- Check: review
- Surfaces: pos
- Rule: A toast is fine for a small error that staff do not need to act on. An error staff must act on goes in a banner or a modal.
- Reason: Shopify's Toast API page lists error display as a use of a toast. Staff are mid-sale and can miss a toast, so Polish keeps anything they must act on on screen. This is Polish's call, and it differs from admin rule ERR-04.
- Source: [Toast API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/toast-api)

## POS-FDB-07

- Check: review
- Surfaces: pos
- Rule: Name the object in a confirmation or an error, for example "Order #1001 updated", "Loyalty points updated for Jane Doe" or "10% discount applied to Blue Sweater (Large)".
- Reason: Shopify's Order details, Customer details and Cart details pages say so. Read the sources for the original wording.
- Source: [Order details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/order-details), [Customer details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/customer-details), [Cart details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/cart-details)

## POS-FDB-08

- Check: review
- Surfaces: pos
- Rule: Say what failed and how to fix it. For hardware, give the step, for example "Cash drawer not responding. Check hardware connections and try again." Never write a generic error.
- Reason: Shopify's Register details and Order details pages say so. Read the sources for the original wording.
- Source: [Register details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/register-details), [Order details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/order-details)

## POS-FDB-09

- Check: review
- Surfaces: pos
- Rule: Show a function that is not available as a disabled control, a modal message or error text that explains the next step.
- Reason: Shopify's Home screen and Cart details pages say so. Read the sources for the original wording.
- Source: [Home screen targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/home-screen), [Cart details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/cart-details)

## POS-FDB-10

- Check: review
- Surfaces: pos
- Rule: Use s-badge for status only: a word or a short phrase, next to what it describes, never tappable.
- Reason: Shopify's Badge page says so. Read the source for the original wording.
- Source: [Badge](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/badge)

## POS-FDB-11

- Check: review
- Surfaces: pos
- Rule: Pick the badge tone by meaning: success for positive, critical for urgent, warning for needs attention, info for neutral. Badge and text also take caution and neutral.
- Reason: Shopify's Badge and Text pages say so. Read the sources for the original wording.
- Source: [Badge](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/badge), [Text](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/text)

## POS-FDB-12

- Check: lint
- Surfaces: pos
- Rule: Badge text is plain text. It can truncate, so keep it short.
- Reason: Shopify's Badge page says so. Read the source for the original wording.
- Source: [Badge](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/badge)

## POS-FDB-13

- Check: review
- Surfaces: pos
- Rule: Use s-spinner for an async wait, with an accessibilityLabel that says what loads. Put it where the content will appear. Show one spinner per screen.
- Reason: Shopify's Spinner page says so. Read the source for the original wording.
- Source: [Spinner](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/spinner)

## POS-FDB-14

- Check: review
- Surfaces: pos
- Rule: For a wait of more than a few seconds, show a status message, not only a spinner.
- Reason: Shopify's Spinner and Modal pages say so. Read the sources for the original wording.
- Source: [Spinner](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/spinner), [Modal](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/modal)

## POS-FDB-15

- Check: review
- Surfaces: pos
- Rule: Give every network request a loading state, error handling, a timeout and a fallback.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-FDB-19

- Check: review
- Surfaces: pos
- Rule: Show a loading state for an image, handle a failed load, and keep the image small.
- Reason: Shopify's Image page says so. Read the source for the original wording.
- Source: [Image](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/image)

## POS-FDB-20

- Check: review
- Surfaces: pos
- Rule: The Cash Drawer API cannot confirm that the drawer opened. Say "Cash drawer open requested", never "opened".
- Reason: Shopify's Cash Drawer API page says so. Read the source for the original wording.
- Source: [Cash Drawer API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/cash-drawer-api)

## POS-FDB-21

- Check: review
- Surfaces: pos
- Rule: Show a long job such as an import or a sync in a modal, with a status message.
- Reason: Shopify's Modal and Toast API pages say so. Read the sources for the original wording.
- Source: [Modal](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/modal), [Toast API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/toast-api)

## POS-FDB-23

- Check: review
- Surfaces: pos
- Rule: A long-running action shows a spinner, sets loading on its button and ends with a toast. POS has no progress bar.
- Reason: Shopify says nothing on this as one rule. This is Polish's call, taken from Shopify's Spinner, Button and Toast API pages.
- Source: [Spinner](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/spinner), [Button](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/button), [Toast API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/toast-api)

## EXT-FDB-01

- Check: lint
- Surfaces: checkout, customer-account
- Rule: A spinner has an accessibilityLabel, or text beside it that names the wait. Use a spinner for a region, not for a button. A button uses loading.
- Reason: A spinner with no name is a silent wait. A button already has a loading state and should not contain a second spinner.
- Source: [Spinner](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/feedback-and-status-indicators/spinner)

## EXT-FDB-02

- Check: review
- Surfaces: checkout, customer-account
- Rule: Use one banner for the message that matters. critical means the buyer is blocked. warning needs attention. success confirms. info is general.
- Reason: Two banners compete. The wrong tone makes a notice look like a failure, or a block look optional.
- Source: [Banner](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/feedback-and-status-indicators/banner)

## EXT-FDB-03

- Check: review
- Surfaces: checkout, customer-account
- Rule: An informational banner can be dismissed. A critical banner stays until the problem is resolved.
- Reason: The buyer must not be able to dismiss the only copy of a blocking error.
- Source: [Banner](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/web-components/feedback-and-status-indicators/banner)

## EXT-FDB-04

- Check: review
- Surfaces: customer-account
- Rule: An error the customer must act on is a banner with tone warning or critical, not a toast.
- Reason: A toast goes away. The customer can miss the only instruction for what to do next.
- Source: [Customer account UX](https://shopify.dev/docs/apps/build/customer-accounts/ux)

## EXT-FDB-05

- Check: review
- Surfaces: customer-account
- Rule: A toast is a few words in the past tense, with no link and no button. Only one shows at a time, and the extension cannot choose how long it stays.
- Reason: A toast is a confirmation, not a second screen. A link in it has nowhere to live once it closes.
- Source: [Toast API](https://shopify.dev/docs/api/customer-account-ui-extensions/2026-10/target-apis/platform-apis/toast-api)

## EXT-FDB-06

- Check: review
- Surfaces: checkout, customer-account
- Rule: An error says what went wrong and how to fix it.
- Reason: Sorry or Something went wrong does not tell the buyer the next step.
- Source: [Customer account UX](https://shopify.dev/docs/apps/build/customer-accounts/ux)

## EXT-FDB-07

- Check: review
- Surfaces: checkout
- Rule: When a checkout mutation fails, put the control back to the state it had before the click.
- Reason: A switch that stays on after a failed save shows a choice that did not stick.
- Source: [Information step](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/targets/checkout/information)

## EXT-FDB-09

- Check: review
- Surfaces: checkout, customer-account
- Rule: A skeleton matches the shape of the content it stands in for.
- Reason: A generic block that then becomes a form shifts the page when the content arrives.
- Source: [Skeleton paragraph](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/typography-and-content/skeleton-paragraph)

## EXT-FDB-10

- Check: review
- Surfaces: checkout
- Rule: Checkout has no toast. Confirmation and failure stay on the page.
- Reason: Polish's call. The checkout component index and target APIs list no toast, so a toast call has nowhere to go.
- Source: [Web components](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components)
