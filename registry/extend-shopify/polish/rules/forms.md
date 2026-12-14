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

## POS-FRM-01

- Check: review
- Surfaces: pos
- Rule: Make field labels specific, for example "Receipt email address" or "Product name", not "Email".
- Reason: Shopify's POS email field page, POS text field page and POS text area page say so. Read the source for the original wording.
- Source: [Email field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/email-field), [Text field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/text-field), [Text area](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/text-area)

## POS-FRM-02

- Check: review
- Surfaces: pos
- Rule: Use details for context and limits, such as "Enter a quantity between 1 and 999" or "Required for digital receipts".
- Reason: Shopify's POS number field page, POS email field page and POS date field page say so. Read the source for the original wording.
- Source: [Number field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/number-field), [Email field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/email-field), [Date field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/date-field)

## POS-FRM-03

- Check: review
- Surfaces: pos
- Rule: Write each error message so it says how to fix the input, and set it through the error property.
- Reason: Shopify's POS email field page and POS date field page say so. Read the source for the original wording.
- Source: [Email field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/email-field), [Date field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/date-field)

## POS-FRM-04

- Check: review
- Surfaces: pos
- Rule: required does not show an error by itself, and the email field does not validate. Show the empty-field error yourself.
- Reason: Shopify's POS text field page and POS email field page say so. Read the source for the original wording.
- Source: [Text field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/text-field), [Email field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/email-field)

## POS-FRM-05

- Check: review
- Surfaces: pos
- Rule: Near maxLength, show how many characters are left in details.
- Reason: Shopify's POS text field page and POS text area page say so. Read the source for the original wording.
- Source: [Text field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/text-field), [Text area](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/text-area)

## POS-FRM-06

- Check: review
- Surfaces: pos
- Rule: In a number field, give a quantity controls stepper, and give a price or a large value controls none. Use inputMode decimal for prices and measures and numeric for counts.
- Reason: Shopify's POS number field page says so. Read the source for the original wording.
- Source: [Number field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/number-field)

## POS-FRM-07

- Check: review
- Surfaces: pos
- Rule: Size a text area by its job: 2 to 3 rows for a short note, 4 to 6 for a description, more for long text.
- Reason: Shopify's POS text area page says so. Read the source for the original wording.
- Source: [Text area](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/text-area)

## POS-FRM-08

- Check: review
- Surfaces: pos
- Rule: Pick the date control by context. A date field is labelled and opens a picker, with no typing. A date picker suits a calendar context. A date spinner suits tight space or nearby dates. Leave room so the on-screen keyboard does not cover the picker.
- Reason: Shopify's POS date field page, POS date picker page and POS date spinner page say so. Read the source for the original wording.
- Source: [Date field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/date-field), [Date picker](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/date-picker), [Date spinner](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/date-spinner)

## POS-FRM-09

- Check: lint
- Surfaces: pos
- Rule: Write a time value as HH:mm:ss with leading zeros. An invalid value resets to empty.
- Reason: Shopify's POS time field page and POS time picker page say so. Read the source for the original wording.
- Source: [Time field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/time-field), [Time picker](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/time-picker)

## POS-FRM-10

- Check: review
- Surfaces: pos
- Rule: In a choice list, use single selection for options that exclude each other and multiple for several. Keep labels short.
- Reason: Shopify's POS choice list page says so. Read the source for the original wording.
- Source: [Choice list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/choice-list)

## POS-FRM-11

- Check: review
- Surfaces: pos
- Rule: Use s-switch for a setting that applies the moment it is flipped, with no confirm step. Label it, and say why when it is disabled.
- Reason: Shopify's POS switch page says so. Read the source for the original wording.
- Source: [Switch](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/switch)

## POS-FRM-12

- Check: review
- Surfaces: pos
- Rule: Use s-search-field to filter one list or section, not as a global search. Write the placeholder as "Search {items}".
- Reason: Shopify's POS search field page says so. Read the source for the original wording.
- Source: [Search field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/search-field)

## POS-FRM-13

- Check: review
- Surfaces: pos
- Rule: In a search field, use the input event to filter as the person types and the change event for costly work. Debounce calls. When the field is cleared, reset the filter.
- Reason: Shopify's POS search field page and POS product search API page say so. Read the source for the original wording.
- Source: [Search field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/search-field), [Product search API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/product-search-api)

## POS-FRM-14

- Check: lint
- Surfaces: pos
- Rule: Put one text-only button or clickable in a text field's accessory slot.
- Reason: Shopify's POS text field page says so. Read the source for the original wording.
- Source: [Text field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/text-field)

## POS-FRM-15

- Check: review
- Surfaces: pos
- Rule: Give first-time hints for spinner-style pickers.
- Reason: Shopify's POS date spinner page says so. Read the source for the original wording.
- Source: [Date spinner](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/date-spinner)

## EXT-FRM-01

- Check: lint
- Surfaces: checkout, customer-account
- Rule: Every field has a visible label, or a label kept for assistive tech with labelAccessibilityVisibility.
- Reason: A field with no label has no name. Hiding the label is allowed only when the accessible name stays.
- Source: [Using web components](https://shopify.dev/docs/api/polaris/using-polaris-web-components)

## EXT-FRM-02

- Check: review
- Surfaces: checkout, customer-account
- Rule: Mark a field the buyer may skip as optional.
- Reason: An unmarked optional field looks required, and buyers stop to fill it.
- Source: [Checkout UX](https://shopify.dev/docs/apps/build/checkout/ux-for-checkout)

## EXT-FRM-03

- Check: review
- Surfaces: checkout, customer-account
- Rule: When a field asks for personal data, the label says why. A date of birth for alcohol says that. A phone number says what it is for.
- Reason: Buyers will not give a personal fact unless the label says the reason.
- Source: [Checkout UX](https://shopify.dev/docs/apps/build/checkout/ux-for-checkout)

## EXT-FRM-04

- Check: review
- Surfaces: checkout
- Rule: Hide the extra field until the buyer asks for it, and keep what they typed if they close it and open it again.
- Reason: A field that appears only when needed stays out of the way. Losing the typed value makes them type it twice.
- Source: [Fields and banners](https://shopify.dev/docs/apps/build/checkout/fields-banners/ux-for-fields)

## EXT-FRM-05

- Check: review
- Surfaces: checkout, customer-account
- Rule: A switch takes effect when it flips. A checkbox waits until submit.
- Reason: A switch that waits, or a checkbox that saves immediately, does the opposite of what the control means.
- Source: [Switch](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/forms/switch)

## EXT-FRM-06

- Check: lint
- Surfaces: checkout, customer-account
- Rule: A form has one submit button.
- Reason: Two submit buttons leave the buyer unsure which one sends the form.
- Source: [Form](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/forms/form)

## EXT-FRM-07

- Check: review
- Surfaces: checkout, customer-account
- Rule: A field error is shown on that field.
- Reason: An error at the top of the page does not say which field to fix.
- Source: [Checkbox](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/forms/checkbox)

## EXT-FRM-08

- Check: review
- Surfaces: checkout
- Rule: Do not ask again for a value the standard checkout form already collects, including payment details.
- Reason: Checkout already asked. Asking again looks like a second, untrusted form.
- Source: [App Store requirements](https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements)

## EXT-FRM-09

- Check: review
- Surfaces: checkout, customer-account
- Rule: A consent control uses a supported policy, and the extension declares collect_buyer_consent before it writes consent.
- Reason: Consent writes go through Shopify's policies. A homemade checkbox is not one of them.
- Source: [Checkout capabilities](https://shopify.dev/docs/apps/build/checkout/capabilities)

## EXT-FRM-10

- Check: review
- Surfaces: checkout
- Rule: An optional charge starts unchecked. The buyer opts in. The price is visible beside the control, not only inside a sentence.
- Reason: A pre-checked charge is an opt-out. The price has to sit on the control that adds it.
- Source: [App Store best practices](https://shopify.dev/docs/apps/launch/shopify-app-store/best-practices)

## EXT-FRM-11

- Check: measure
- Surfaces: checkout, customer-account
- Rule: A drop zone is at least 100 by 100 px.
- Reason: A smaller target is too hard to hit, and the drop zone page states that minimum.
- Source: [Drop zone](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/forms/drop-zone)

## EXT-FRM-12

- Check: review
- Surfaces: checkout, customer-account
- Rule: Four or more options use a select. A choice list stays short.
- Reason: A long choice list is a wall of radios. A select holds the long set.
- Source: [Select](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/forms/select)

## EXT-FRM-13

- Check: review
- Surfaces: checkout, customer-account
- Rule: Do not pre-fill a password field.
- Reason: A filled password field shows a secret the buyer did not just type, and it can be the wrong account.
- Source: [Password field](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/forms/password-field)
