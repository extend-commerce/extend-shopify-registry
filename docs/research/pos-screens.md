# Which POS screens to template first

Research for ticket #30, part of map #27. Checked 2026-12-11 against Shopify's docs at `latest` (API version 2026-10).

## Answer

Template these five, in this order:

1. **Smart grid tile and full-screen modal.** The home screen entry point. Every POS app starts here.
2. **Action menu item and action modal on a native detail screen.** One template, with the target as a parameter (cart line item, customer, order, product, draft order, post-purchase, register).
3. **Block on a native detail screen.** Inline content with one action button that opens a modal.
4. **Form modal.** Fields, validation, a single save action, a toast, and a loading state on the button.
5. **List, search and select, with loading, empty and error states.** Includes the step from the list to a second screen.

The loading, empty and error views are not a sixth template. They are switchable states inside templates 4 and 5, the same way phase one switches states on the admin list page.

Two things are not templates, and should be rules instead:

- **Long-running action with progress.** POS has no progress bar. The only parts are a spinner, a loading flag on a button, and a toast. That fits in a rule ("show a spinner, disable the button, end with a toast"), not a screen.
- **A separate detail screen.** A detail screen in a POS extension is a second `s-page` reached with `navigation.navigate()`. It belongs inside template 5, not on its own.

How sure am I about "most built": Shopify publishes no usage numbers for POS extensions, so I could not confirm which screens apps build most (unverified). The ranking comes from what Shopify itself scaffolds, teaches and ships in its reference app. That is a fair proxy for what agents will be asked to build, because agents copy the same material.

## Why these five

### 1. Smart grid tile and modal

- The CLI's default POS template, `pos_smart_grid`, generates exactly this pair: `pos.home.tile.render` and `pos.home.modal.render` ([extensions-templates, pos-smart-grid](https://github.com/Shopify/extensions-templates/tree/main/pos-smart-grid)).
- All three of Shopify's own POS tutorials use it: [discount](https://shopify.dev/docs/apps/build/pos/tutorials/build-discount-extension), print and [subscription](https://shopify.dev/docs/apps/build/pos/tutorials/build-subscription-extension) ([tutorial code](https://github.com/Shopify/pos-ui-extensions-tutorials)).
- The tile has a few props worth getting right: `heading`, `subheading`, `itemCount`, `tone` and `disabled` ([Tile](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/tile.md)). Tiles are expected to react to the cart: the discount tutorial disables the tile until the cart passes a value, using `shopify.cart.current.subscribe`.
- Fix-round risks this template removes:
  - Only one tile per extension ([home screen limits](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/home-screen.md)).
  - The modal must start with `s-page` and put content in `s-scroll-box`. The discount tutorial says most components belong in a scroll box so the UI works on different device sizes.
  - Shopify's own guidance on titles: action-oriented ("Apply loyalty discount", not "Loyalty app") ([home screen best practices](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/home-screen.md)).

### 2. Action menu item and action modal

- Every native detail screen has the same pair: `pos.<screen>.action.menu-item.render` and `pos.<screen>.action.render`. Shopify's [targets page](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets.md) lists them for cart line item, customer, draft order, order, post-purchase, product and register details.
- The CLI scaffolds this as `pos_action` ([template](https://github.com/Shopify/extensions-templates/tree/main/pos-action)). Shopify's reference subscriptions app builds it for the cart line item, next to its tile ([extensions/pos-extension](https://github.com/Shopify/subscriptions-reference-app/tree/main/extensions/pos-extension)).
- Because the screens are identical in shape, one template with a target parameter covers seven screens. That is the best return per template.
- Fix-round risks:
  - **One button only** in a menu item target ([limits on each target page](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/cart-details.md)).
  - The scaffold's own comment says you can omit the menu item target, and POS then provides a default menu item that opens the modal ([template toml](https://github.com/Shopify/extensions-templates/blob/main/pos-action/shopify.extension.toml.liquid)). Agents will otherwise write a menu item that does nothing new.
  - **Context data is thin.** The Customer API gives only the customer ID. The Order API gives the order ID, name and customer ID. The Product API gives the product and variant IDs. Line item data is read-only; changes go through the Cart API ([customer](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/customer-details.md), [order](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/order-details.md), [product](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/product-details.md)). Anything more needs a backend call or direct Admin API access with the right scopes ([POS UI extensions overview](https://shopify.dev/docs/api/pos-ui-extensions/latest.md)).
  - Shopify asks for item-specific labels and confirmations, such as "10% discount applied to Blue Sweater (Large)" ([cart details best practices](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/cart-details.md)).

### 3. Block on a native screen

- Block targets (`pos.customer-details.block.render` and the same for draft order, order, post-purchase, product and register) render inline content inside native screens. The CLI scaffolds this as `pos_block` ([template](https://github.com/Shopify/extensions-templates/tree/main/pos-block)).
- The root is `s-pos-block`, with the action button in its `secondary-actions` slot.
- Fix-round risk: blocks allow **only 14 components** (badge, box, button, date picker, date spinner, heading, icon, image, modal, pos block, section, stack, text, time picker). There is no scroll box, text field, list, spinner or empty state ([customer details block](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/customer-details.md)). An agent that builds a full form in a block will fail.
- Good for status and metrics (loyalty tier, points, eligibility). Shopify says so in its [customer details best practices](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/customer-details.md).

### 4. Form modal

- Shopify's component set for forms: text field, number field, email field, text area, choice list, switch, date and time fields ([web components index](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components.md)).
- The save action goes in the page's `secondary-actions` slot, which accepts **a single button only** ([Page](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/page.md)). The subscription reference app does exactly this with its Save button, disabled until data has loaded.
- The print tutorial shows the loading pattern: a button with `loading` and `disabled` while the work runs, and a try/catch around the call ([print modal code](https://github.com/Shopify/pos-ui-extensions-tutorials/blob/main/example-pos-ui-extensions--printer--preact/extensions/print-tutorial/src/PrintModal.jsx)).
- Toast is the confirmation channel: `shopify.toast.show(text)`, text only ([Toast API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/toast-api.md)).
- Shopify's wording guidance for confirmations: name what changed, for example "Loyalty points updated for Jane Doe" ([customer details best practices](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/customer-details.md)).

### 5. List, search and select, with states

- `s-pos-list` is a virtualized list built from row data and item templates, with `onRowClick`, `loadingMore` and `onLoadMore` for paging ([POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list.md)). It needs POS 11.17.0 or later. The search field and empty state are separate components ([Search field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/search-field.md), [Empty state](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/empty-state.md)).
- Shopify's examples show two ways to build a selectable list: `s-choice-list` in the print tutorial, and `s-clickable` rows inside an `s-section` in the subscription reference app, which then calls `navigation.navigate('subscription', {state: {...}})` to open a second screen.
- The reference app is also the best source for states. It has a four-state async type (`idle`, `loading`, `error`, `success`), an empty view and an error view with a retry button ([SubscriptionScreen.tsx](https://github.com/Shopify/subscriptions-reference-app/blob/main/extensions/pos-extension/src/screens/SubscriptionScreen.tsx), [asyncState.ts](https://github.com/Shopify/subscriptions-reference-app/blob/main/extensions/pos-extension/src/utils/asyncState.ts)). Its copy is a good model: "Can't load purchase plans" with "Check your connection and try again", and an empty view reading "No purchase options available" ([en.default.json](https://github.com/Shopify/subscriptions-reference-app/blob/main/extensions/pos-extension/locales/en.default.json)).
- Fix-round risks:
  - The reference app builds its empty and error views by hand from a stack, an icon and a button. `s-empty-state` now exists, takes a heading, subheading, a graphic slot (icon types `alert-circle`, `search`, `info`, `circle-info` only) and primary and secondary action slots. An agent copying older examples will hand-roll it.
  - Each screen runs in its own sandbox, so module variables are not shared across navigations. Data must travel in `navigate()` state or the Storage API ([Navigation API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/navigation-api.md)).
  - In a `s-pos-list` row, a switch cannot be tapped on its own. Tapping anywhere on the row fires `onRowClick`, and you update the row's data to flip the switch (from the Shopify example on the POS list page).
  - Offline: extensions can run offline only if the TOML sets `runs_offline = true`, and Direct API access and app authentication then fail. The Connectivity API tells you the network status ([overview, offline section](https://shopify.dev/docs/api/pos-ui-extensions/latest.md)). So the error state needs an offline variant.

## Cross-cutting findings that matter for all five

- **Two code styles exist, and agents will mix them.** Current docs and tutorials use Preact with `s-` web components (`s-tile`, `s-page`, `s-scroll-box`, `s-button` with `onClick`). The CLI templates still carry older flavors that use `Tile`, `Navigator`, `Screen`, `ScrollView` and `onPress` from `@shopify/ui-extensions-react/point-of-sale`. The Preact flavor sets `api_version = "2026-10"` and the other flavors `2025-07` ([pos-smart-grid template](https://github.com/Shopify/extensions-templates/blob/main/pos-smart-grid/src/Tile.liquid), [pos-action toml](https://github.com/Shopify/extensions-templates/blob/main/pos-action/shopify.extension.toml.liquid)). Our templates should be Preact `s-` only, and a rule should say so. This is likely the biggest single source of wrong code.
- **Web components need POS 10.19 or later** ([web components index](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components.md)).
- **A component given a bad property replaces the whole extension with a non-descriptive error screen** ([debugging](https://shopify.dev/docs/apps/build/pos/debugging.md)). Agents need valid props the first time, which is another reason to ship checked templates.
- **Shopify's tooling already validates code.** The Shopify AI Toolkit's POS reference requires a target for validation and tells agents to scaffold with the CLI rather than hand-write config ([pos-ui.md](https://github.com/Shopify/Shopify-AI-Toolkit/blob/main/skills/shopify/references/pos-ui.md)). Polish should sit beside it, as in phase one: Polish supplies the pattern, the Dev MCP validates it.

## What I could not verify

- Which screens apps build most. No usage data from Shopify.
- The exact target count. The `latest` targets page lists 23 targets. The Shopify AI Toolkit reference also lists exchange, return and receipt header and footer targets that the targets page does not show. They may belong to a different version. Our generic action and block templates would cover them anyway.
- How a menu item gets its label when the `s-button` has no text, as in the scaffold. The toml comment says POS supplies a default menu item if you omit the target. I did not find where the label comes from in either case.
- I did not run any extension in POS or in a browser. Everything above is from docs and source.

## Questions for Hasham

1. **Old React style or not.** I recommend we template only the current Preact style with `s-` components, and put "never use `Navigator`, `Screen` or `onPress`" in the rules. Any app still stuck on an older API version would have to look elsewhere. Is that fine?
2. **One action template or several.** I propose one action template with the screen as a parameter, plus one block template the same way. The alternative is a separate template per screen, which is seven times the upkeep for the same shape. Fine to go with the parameter?
3. **Does this match what your own team builds?** My ranking comes from Shopify's material, not from your apps. If your POS extensions lean on a screen that is missing here, such as a multi-step flow with several pages, tell me which and I will check it against the docs before the spec.
