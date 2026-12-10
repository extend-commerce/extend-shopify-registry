# Forms rules

Rules for forms, fields, validation and saving.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## FRM-01

- Check: review
- Rule: Save forms through the App Bridge save bar. A form with its own Save button instead of the save bar fails review.
- Reason: Built for Shopify requirement 4.1.5. Apps are rejected for breaking it.
- Source: [Forms guidelines](https://shopify.dev/docs/apps/design/user-experience/forms), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [Save bar documentation](https://shopify.dev/docs/api/app-home/latest/apis/save-bar)

## FRM-02

- Check: review
- Rule: While the save bar shows, the merchant cannot leave the form without choosing Save or Discard.
- Reason: Built for Shopify requirement 4.1.5. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## FRM-03

- Check: review
- Rule: Use either `data-save-bar` on the form or the programmatic save bar for a form. Never both.
- Reason: Shopify's save bar documentation says so. Read the source for the original wording.
- Source: [Save bar documentation](https://shopify.dev/docs/api/app-home/latest/apis/save-bar)

## FRM-04

- Check: review
- Rule: Do not auto-save or validate continuously. It clashes with the standard admin save flow.
- Reason: Shopify's forms guidelines say so. Read the source for the original wording.
- Source: [Forms guidelines](https://shopify.dev/docs/apps/design/user-experience/forms)

## FRM-05

- Check: review
- Rule: Space forms with `s-stack`.
- Reason: Shopify's forms guidelines say so. Read the source for the original wording.
- Source: [Forms guidelines](https://shopify.dev/docs/apps/design/user-experience/forms)

## FRM-06

- Check: review
- Rule: Use progressive disclosure when fields depend on other values.
- Reason: Shopify's forms guidelines say so. Read the source for the original wording.
- Source: [Forms guidelines](https://shopify.dev/docs/apps/design/user-experience/forms)

## FRM-07

- Check: review
- Rule: With more than five inputs, split the form into titled sections in one card, or into several cards with headers. Never one big complex form.
- Reason: Built for Shopify requirement 4.3.4. Apps are rejected for breaking it.
- Source: [Forms guidelines](https://shopify.dev/docs/apps/design/user-experience/forms), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## FRM-08

- Check: review
- Rule: Give each object its own page for editing, like the admin does for a product or variant.
- Reason: Shopify's forms guidelines say so. Read the source for the original wording.
- Source: [Forms guidelines](https://shopify.dev/docs/apps/design/user-experience/forms)

## FRM-09

- Check: review
- Rule: In the settings template, make each group of settings a section. Use `subheading` to say what it controls, not a paragraph in the body.
- Reason: Shopify's settings template say so. Read the source for the original wording.
- Source: [Settings template](https://shopify.dev/docs/api/app-home/latest/patterns/templates/settings)

## FRM-10

- Check: review
- Rule: Show errors under the field, in red text, and only after focus leaves the field.
- Reason: Shopify's alerts guidelines say so. Read the source for the original wording.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## FRM-11

- Check: review
- Rule: No field shows an error before the merchant touches it. A red field always has an error message.
- Reason: Built for Shopify requirement 4.2.4. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## FRM-12

- Check: review
- Rule: Every field label has enough context (a "Time" field says which unit).
- Reason: Built for Shopify requirement 4.2.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## FRM-13

- Check: review
- Rule: Address forms use this order: name, address, apartment (optional), city, then country, province, postal code. No extra fields.
- Reason: Shopify's grammar and mechanics guidelines say so. Read the source for the original wording.
- Source: [Grammar and mechanics guidelines](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)

## FRM-15

- Check: review
- Rule: A consent checkbox uses "I agree to...", not "You agree to...".
- Reason: Shopify's grammar and mechanics guidelines say so. Read the source for the original wording.
- Source: [Grammar and mechanics guidelines](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)

## FRM-17

- Check: review
- Rule: Ask for merchant information only when needed, and say why.
- Reason: Shopify's app home page guidelines say so. Read the source for the original wording.
- Source: [App home page guidelines](https://shopify.dev/docs/apps/design/user-experience/app-home-page), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
