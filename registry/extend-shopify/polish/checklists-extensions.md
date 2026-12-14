# Extension checklists

Two short yes or no lists for checkout and customer account extensions. Yes means pass. Answer both before handing work back, and fix every no, or write the reason in the pull request.

## Copy checklist

1. Does every heading, button and menu label say what will happen, in sentence case, with no "OK", "Submit" or "Click here"?
2. Does the screen sound like the merchant talking to their customer, with no app name, logo or "supported by"?
3. Is there one primary action, and is it the next thing the buyer actually needs?
4. Does every personal field say why it is asked, and is every optional field marked optional?
5. Is a price the buyer will pay shown beside the control that adds it, with that control off until they opt in?
6. Does every error say what went wrong and how to fix it, and does an error they must act on sit in a banner rather than a toast?
7. Does a confirmation name the thing that changed, in the past tense, without "successfully"?
8. Is it free of the app selling itself, a countdown or a promised outcome?
9. Does every buyer string come from a locale file, with a default locale and every plural form that locale needs?
10. Are numbers, dates and prices formatted with `i18n` or `Intl.NumberFormat`, `Intl.DateTimeFormat` and `Intl.PluralRules`?
11. Does the announcement, if there is one, fit the bar, with anything longer opened in a modal?
12. Does it still read with a long name, with one item and with many items?

## Design checklist

1. Does `validate` pass for every file with its exact target and API version 2026-10, and is every tag one that target allows?
2. Is every element an `s-*` component, with no HTML and no CSS?
3. Is the extension Preact, with no React import and no `reactExtension`?
4. Does every field have a label, every image an `alt`, and every spinner and scroll box an accessible name?
5. Does every network call have a loading state, a timeout and a visible failure, and does a checkout call the buyer is waiting on return in under one second?
6. If the extension blocks the buyer, is that a cart and checkout validation function, with no call to `buyerJourney.intercept`?
7. On a phone, in guest checkout and in Shop Pay, does the layout still make sense, including when shipping is absent?
8. Is the Brotli quality 11 bundle 64 KB or smaller, or 128 KB or smaller for a customer account full page?
9. Does an order-status block render nothing when it has nothing to show, and does it wait until `shopify.order.value` exists?
10. Has it been looked at in a dev store checkout or customer account, not only in a code review?
