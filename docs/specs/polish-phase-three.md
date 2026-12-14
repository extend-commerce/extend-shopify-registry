Spec for Polish phase three: checkout and customer accounts. It follows [the phase two spec](polish-phase-two.md) and reuses its parts. Where this spec says nothing, phase two's decision for POS applies.

Research notes, one file each under `docs/research/`: `research/ext-components` (targets, tags, props, APIs), `research/ext-guidelines` (rule candidates), `research/ext-screens` (templates, and `ext-look.md` for the look). Read the one a ticket touches. Take what the ticket says and cite Shopify's URL, not the note.

## Problem

Our team also builds checkout UI extensions and customer account UI extensions. Agents get them wrong in their own ways:

- They write the old React style. Since 2025-10 both surfaces are Preact, `s-*` tags and a global `shopify`.
- They ignore the result of a cart change. `applyMetafieldChange`, `applyNoteChange` and `applyCartLinesChange` resolve with `{ type: "error" }` instead of throwing, so a failed save looks saved.
- They skip `shopify.instructions`, so a control shows where the buyer cannot use it.
- They call `buyerJourney.intercept`, which Shopify deprecated in favour of a cart and checkout validation function.
- They write to buyers in the admin's voice, or congratulate them.

Nobody can look at these extensions without a dev store, and checkout steps need Shopify Plus.

## Solution

Two more surfaces, `checkout` and `customer-account`, with the same three parts: templates, rules and checks. The gallery draws an approximate preview. `shopify app dev` stays the picture of record.

Success signal: checkout and customer account pull requests reach review with no comment that a Polish check could have caught.

## Decisions

### Surfaces and tools

- `Surface` becomes `admin`, `pos`, `checkout`, `customer-account`. The tool list stays at seven. Admin and POS answers do not change, apart from the footer and the "Other surfaces" section that name the new ones. Pin tests hold both.
- `start_here` has a workflow for each surface. Templates carry targets, capabilities and access scopes.

### Rules

- IDs start with `EXT-` for rules that cover checkout, or both surfaces, and `CAC-` for customer accounts only. The research prefix `EXT-BJ` becomes `EXT-BLK`, so every prefix keeps three letters. Candidate numbers stay, with gaps.
- New topics: `extension targets` (`EXT-TGT`, `EXT-PRE`, `EXT-BLK`, `CAC-PAG`, `CAC-ACT`, `CAC-ORD`), `extension components` (`EXT-CMP`, `EXT-ACC`) and `extension data` (`EXT-PRF`, `EXT-PRV`). `EXT-FRM` joins `forms`, `EXT-FDB` joins `errors` and `empty states`, `EXT-CPY` joins `copy`.
- Each rule is written fresh, names its surfaces and cites its source. An inferred rule says that it is Polish's call.
- `EXT-BLK-02` is a lint: do not call `buyerJourney.intercept` or `useBuyerJourneyIntercept`. The fix is a cart and checkout validation function. This replaces the candidate about `block_progress`, because the method it guards is deprecated.
- Buyers are customers, not merchants. The admin copy rules that also fit buyers are the list in `ext-guidelines.md`. They get the two surfaces added. The others stay as they are. "Successfully" stays banned, even where Shopify's own example says it.
- A lint rule always has a check. A candidate that no text check can catch honestly becomes a review rule.
- Two checklists per new surface pair: one copy checklist and one design checklist, shared by both surfaces, in `checklists-extensions.md`.

### Checks

- `check_design` for both surfaces: allowed tags for the target, unknown targets, raw HTML, CSS and classes, the old React style, and the lint rules above. The allowed tags come from a table committed in the repo, because the deployed server does not ship the dev packages. A drift test compares the table with the installed `@shopify/ui-extensions` types.
- Checks that POS already has (literal text, secrets, icon names, scanning) are shared, not copied.
- A check never guesses. When code could be right, it passes.

### Preview

- `polaris-2.js` is not used. It lacks 20 of the 69 tags and draws the rest in the admin's look.
- Polish draws all 69 tags itself, in the default checkout look, with the base that the POS previewer already has. Every look value lives in one token file, marked `measured`, `derived` or `guessed`, and the preview says it is approximate. Shopify's component images are treated as twice the CSS size (a 102 px button is 51 px), which is `derived`.
- Spacing keywords use Shopify's App Home table, marked `guessed` for these surfaces.
- The host page is a plain stand-in: a checkout page with a main column and an order summary, a thank-you page, an order status page, an order list, a profile page and a customer account full page. Two widths: desktop and mobile. There is one colour mode, because a merchant's branding decides the colours.
- The stand-ins cover the APIs the templates call, with realistic failures: a cart change that resolves with an error, an instruction that says no, a slow answer, a rejected fetch.

### Templates

Checkout:

| Name | Target | Job |
| --- | --- | --- |
| `checkout-banner` | `purchase.checkout.block.render` | A merchant-written message, from settings |
| `checkout-metafield-field` | `purchase.checkout.block.render` | A choice the buyer makes, saved to a cart metafield |
| `checkout-product-offer` | `purchase.checkout.block.render` | Up to two products the buyer can add |
| `checkout-order-note` | `purchase.checkout.block.render` | Delivery instructions, saved as the order note |
| `checkout-thank-you-survey` | `purchase.thank-you.block.render` | A short survey, sent to the app's server |

Customer accounts:

| Name | Target | Job |
| --- | --- | --- |
| `account-order-status-block` | `customer-account.order-status.block.render` | What the app knows about this order |
| `account-order-action` | `customer-account.order.action.menu-item.render` and `customer-account.order.action.render` | An order button and its modal |
| `account-list-page` | `customer-account.page.render` | A full page with a list the customer can change |
| `account-order-form-page` | `customer-account.order.page.render` | A full page with a form about one order |
| `account-profile-block` | `customer-account.profile.block.render` | A block on the profile that opens the app's page |

Rules for every template:

- It reads the result of each cart change, and shows an error the buyer can act on. Shopify's `message` is for developers and never reaches the buyer.
- It checks `shopify.instructions` before it offers a control. An instruction can say yes and the change can still fail, as with Apple Pay, so both paths exist.
- A change that a buyer makes while an earlier one is running is not lost, and an older answer never replaces a newer choice.
- A request has a 10 second timeout. A failed or timed-out write says it did not finish, never that nothing changed.
- Nothing renders when there is nothing useful to say. An extension never leaves an empty card in a checkout.
- The primary button style belongs to Pay and Continue. A checkout template uses secondary buttons.
- Each has loading, empty, error, success and worst-case states where they can happen, all in the gallery.
- The bundle is 64 KB or smaller, or 128 KB for a customer account full page. Shopify measures it after Brotli at quality 11, and the test does the same.
- The catalogue says what the merchant or the app owner must do before it works: capability, access scope, protected customer data, network access, placement in the editor.

## Out of scope

- The visual builder and sign-in for the team.
- Post-purchase offers. They are a separate extension type with the old React style.
- The `@private`, `@experimental` and deprecated `Checkout::` targets. The checks know them only well enough to say what to use instead.
- Functions, such as cart and checkout validation.

## Not verified

- No extension ran in a dev store. No store has Polish's templates installed.
- The default checkout look beyond Shopify's component images: fonts, text sizes, column widths, banner colours.
