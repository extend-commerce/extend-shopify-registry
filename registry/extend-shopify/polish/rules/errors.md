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
