# POS design and content guidelines as rule candidates

Research for ticket #28, part of map #27 (Polish phase two: POS). Docs read on 2026-12-11. POS UI extensions API version in the docs: 2026-10 (latest).

## The answer

Shopify has no standalone POS design, UX or content guidelines. I checked the shopify.dev sitemap (8,965 pages), the admin App Design Guidelines, the content guidelines and the Built for Shopify requirements. None of them has a POS rule. The one mention of POS is an example sentence in the voice and tone page.

POS guidance lives in three places instead:

- A "Best practices" and "Limitations" block on each POS component page, each target page and each target API page. This is where almost every rule below comes from.
- One performance page for POS, with the only numbers Shopify gives (44 px touch targets, 8 px gaps, 2 second responses).
- The POS UI extensions reference (offline mode, bundle size, one tile per extension).

What this means for phase two:

1. The POS rule set is built from about 70 reference pages, not from a guideline. Every rule below cites the page it came from. Where Shopify says nothing (copy, grammar, tone), the phase one admin rules are the only rules there are. I mark those "inferred".
2. 171 candidates: 38 lint, 128 review, 5 measure. Most POS rules are judgement calls. The lint-able ones are mostly about structure: which component a target allows, one tile, one button, one action per section, stable row IDs. The five measurable ones are the 44 px and 8 px touch numbers, the 2 second response, the 64 KB bundle and memory.
3. Phase one carries over in three ways. The copy, grammar and colour-tone rules carry as inferred. The loading, empty, banner and badge rules carry with small changes. Everything about admin page chrome, tables, filters, save bar, onboarding, home page, CSS motion and Built for Shopify does not apply.
4. Five phase one rules point the wrong way for POS and need a POS version: ERR-04 (no error toasts), ERR-11 (three-word toasts), ERR-12 (banners), VOI-10 (no "successfully") and ACT-10 (icon-only buttons). Details in "Where POS disagrees with phase one".
5. One thing blocks agents who think admin: the POS block targets only allow 14 components. No spinner, banner, empty state, list or text field. A block's loading and empty states have to be built from text, icon and section. This is lint-able and worth a rule on day one (POS-TGT-01).

Recommendation: write the POS rules as one new rule file per topic, same format as phase one, with the IDs proposed here (prefix `POS-`). Ship the lint and measure rules first, then the review rules.

## How to read the tables

- Check: `lint` means a script can catch it, `review` means a person or an agent has to look, `measure` has a number to test. Same meaning as phase one.
- Phase one: `Carry XXX-nn` means the same rule applies unchanged. `Change XXX-nn` means the idea carries but the rule differs for POS. `New` means phase one has nothing like it.
- Source: a link label, defined in the "Sources" list at the bottom. Each label is one shopify.dev page.
- Any rule marked "unverified" is my reading and I could not confirm it in the docs.
- Rule IDs are proposals.

## Targets and structure

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-TGT-01 | lint | Render only components the target allows. Tile target: `s-tile` only. Menu item target: `s-button` only. Block targets: Badge, Box, Button, Date picker, Date spinner, Heading, Icon, Image, Modal, POS block, Section, Stack, Text, Time picker. Modal targets: 34 components. | New | [t-home], [t-product], [comp-overview] |
| POS-TGT-02 | lint | One `s-tile` per extension, on the `pos.home.tile.render` target. | New | [tile], [t-home] |
| POS-TGT-03 | lint | One `s-button` per extension on a menu item target. | New | [t-cart], [t-customer], [t-order] |
| POS-TGT-04 | review | Pick the target by job. Tile: status, quick action, entry to a workflow. Menu item: entry that opens a modal. Modal: forms, multi-step work, full workflows. Block: inline content such as metrics or instructions. | New | [ref], [build] |
| POS-TGT-05 | review | A tile or menu item opens its workflow with `shopify.action.presentModal()`. It does not do complex work in the click handler. | New | [tile], [a-action] |
| POS-TGT-06 | lint | `presentModal()` runs from a user tap, never at start-up or from background code. | New | [a-action] |
| POS-TGT-07 | review | Use the background target (`pos.app.ready.data`) only for session work with no UI. If staff must see, confirm or act, use a render target. Make start-up code safe to run more than once. | New | [t-bg] |
| POS-TGT-08 | lint | The Navigation API and the Scanner API are used only in modal action targets. | New | [a-nav], [a-scan] |
| POS-TGT-09 | measure | The compiled extension bundle is 64 KB or smaller. Shopify enforces this at deploy. | New | [ref] |
| POS-TGT-10 | review | Do not assume your target shows. Register details extensions appear only for staff with register permission, and a session token exists only for users with app permission. Give a fallback. | New | [t-register], [a-session] |

## Tiles (home screen smart grid)

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-TIL-01 | review | The tile heading is action-oriented and specific: "Apply loyalty discount", not "Loyalty app". | Carry ACT-09 | [tile], [t-home] |
| POS-TIL-02 | review | The subheading carries live context: cart total, eligibility, current status. | New | [tile], [t-home] |
| POS-TIL-03 | review | Use `itemCount` for things staff can act on (pending items, alerts), not for plain information. Keep it a small integer. It may clamp or abbreviate large numbers. | New | [tile] |
| POS-TIL-04 | review | Update the tile as soon as the data changes (enabled state, badge, subheading) so staff see the system responding. | New | [t-home] |
| POS-TIL-05 | review | When a function is unavailable, show a disabled tile with the reason in the subheading, or explain in the modal. Do not hide it silently. | Change ACT-11 | [t-home] |
| POS-TIL-06 | lint | Tiles take taps and long press only. No swipe, drag or other gestures. | Carry DES-26 | [tile] |

## Actions: buttons, links, clickable

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-ACT-01 | lint | Button text is action-oriented ("Save customer", "Process payment"), never "OK" or "Submit". | Carry ACT-09 | [button] |
| POS-ACT-02 | review | `primary` for the main action, `secondary` for supporting ones. `tone="critical"` for destructive ones. | Carry ACT-05, ACT-06, ACT-08 | [button] |
| POS-ACT-03 | review | Group related actions. Keep destructive actions apart from the rest so a tap cannot hit them by accident. | Change ACT-08 | [button] |
| POS-ACT-04 | lint | Set `loading` on a button while its async work runs. This also disables it, which stops double submits. | Carry ACT-11 | [button] |
| POS-ACT-05 | lint | Button content is plain text. No nested components. | New | [button] |
| POS-ACT-06 | review | Use `s-button` for primary and critical actions. Use `s-link` for light actions inside text. Use `s-clickable` only for custom tappable regions. | New | [link], [clickable] |
| POS-ACT-07 | review | `s-clickable` wraps only non-interactive content (text, image, icon). Add your own focus and pressed look, and show a disabled look, because children stay focusable when it is disabled. | New | [clickable] |
| POS-ACT-08 | lint | Open and close a modal with a button's `command` (`--show`, `--hide`, `--toggle`) and `commandFor` set to the modal id. | New | [button], [modal] |
| POS-ACT-09 | review | Menu item labels say what will happen to this object: "Update loyalty tier", "Open cash drawer", "Add tracking number". Not "Customer App" or "Register tools". | Carry ACT-14 | [t-customer], [t-register], [t-order] |
| POS-ACT-10 | review | Icon-only controls need an accessible name. `s-button` has no `accessibilityLabel` property and only takes text, so there is no icon-only button. Unverified how an icon in `s-clickable` is announced. | Change ACT-10 | [button], [icon], [clickable] |
| POS-ACT-11 | review | Do not mix the primary action with unrelated actions. | Carry ACT-12 | [button] |

## Touch and device

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-TCH-01 | measure | Every interactive element is at least 44 by 44 px. | Change ACC-08 (admin applies it to primary controls only) | [perf] |
| POS-TCH-02 | measure | At least 8 px between touch targets. | New | [perf] |
| POS-TCH-03 | review | Use the `s-button` component for critical actions so the platform sizes it. | New | [perf] |
| POS-TCH-04 | review | Design for tablet and phone from the start. Use relative sizes, not fixed pixels. Check the layout on a small and a large screen. | Carry LAY-20 | [perf], [a-device] |
| POS-TCH-05 | review | Adapt layout and component sizes to the device with the Device API (`isTablet`) where the layout differs. | New | [a-device] |
| POS-TCH-06 | review | Design in Shopify's POS Figma UI kit. | New | [perf] |
| POS-TCH-07 | lint | No percentage sizes in a stack inside a scrollable container on mobile. | New | [stack] |

## Modals and full-screen pages

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-MOD-01 | review | `s-modal` is for confirmations, critical information and short focused tasks. It blocks the screen behind it. | Carry LAY-30 | [modal] |
| POS-MOD-02 | lint | Every modal has a short `heading` that says its purpose or action. | Carry LAY-30 | [modal] |
| POS-MOD-03 | review | For a destructive confirmation, set `tone="critical"` on the `primary-action` button. Otherwise leave the tone alone. | Carry ACT-08 | [modal] |
| POS-MOD-04 | review | Give a way out: a "Cancel" or "Go back" in `secondary-actions`. | Carry ACT-08 | [modal] |
| POS-MOD-05 | review | Keep modal content to what is essential. Split a long workflow into steps. | Carry CON-05 | [modal] |
| POS-MOD-06 | lint | Never show two modals at once. | New | [modal] |
| POS-MOD-07 | review | Without a `primary-action`, a modal shows an info tone and an "OK" button. Add your own action when the modal needs a decision. | New | [modal] |
| POS-MOD-08 | review | A full-screen workflow uses `s-page` inside a modal action target. Do not use `s-page` for inline or block content. | New | [page] |
| POS-MOD-09 | review | Page `heading` and `subheading` say the purpose and the current step of the workflow. | Carry LAY-04 | [page] |
| POS-MOD-10 | lint | `s-page` `secondary-actions` holds one button, the page's most important action. Anything else goes in the page body. | Change ACT-01 | [page] |
| POS-MOD-11 | review | The `aside` slot is for navigation, help or supporting information. | Change LAY-10 | [page] |
| POS-MOD-12 | review | Handle dismissal. Save progress where you can. Say clearly when an operation was left incomplete. | New | [a-action] |
| POS-MOD-13 | review | Use a modal workflow only when the task needs more room, several steps or complex input. Simple actions stay on a button. | New | [a-action] |
| POS-MOD-14 | review | The entry label (tile, menu item) says what the modal contains or does. | Carry ACT-09 | [a-action] |
| POS-MOD-15 | review | Big forms belong in a full-screen modal page, not in a small `s-modal`. | Change LAY-31 | [t-home], [modal], [page] |

## Navigation

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-NAV-01 | review | Navigate between screens by URL, so a screen has an address. Pass context between screens in `state`. | New | [a-nav] |
| POS-NAV-02 | lint | Navigation `state` holds serialisable data only: no functions, class instances or circular references. | New | [a-nav] |
| POS-NAV-03 | review | Each pushed screen stays in memory. For a small change of view, swap components instead of adding a screen. | New | [perf] |
| POS-NAV-04 | review | A sub-screen has a back path to its parent. Shopify says `s-page` supports "navigation titles and back button support". Unverified how the back button is controlled. | Carry LAY-06 | [comp-overview], [page] |
| POS-NAV-05 | review | Tabs: short, predictable labels. Each tab's `controls` matches a panel `id`. | Carry LAY-22 | [tabs] |

## Blocks, sections and layout

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-BLK-01 | review | Wrap block content in `s-pos-block`. Give it a short, specific `heading`. With no heading it uses the extension description, so write that description as if it is the heading. | New | [pos-block] |
| POS-BLK-02 | lint | One secondary action per block. | Change ACT-03 | [pos-block] |
| POS-BLK-03 | review | A block shows only the most relevant actions for its own content. It must not crowd the native screen. | Carry LAY-19 | [pos-block] |
| POS-BLK-04 | review | A block shows status and the facts behind a decision: tier, points, "Low stock - 5 remaining", eligibility. Keep the data current and clearly labelled. | New | [t-customer], [t-product], [t-register] |
| POS-BLK-05 | review | On a line item screen, show which item: title, variant and any applied discount. | New | [t-cart] |
| POS-BLK-06 | review | A block cannot use `s-spinner`, `s-banner`, `s-empty-state` or `s-pos-list`. Build its loading and empty states from text, icon and section, or move the work to a modal. | Change EMP-07 | [t-product], [comp-overview] |
| POS-BLK-07 | review | `s-section`: a descriptive `heading`, one `secondary-actions` button that applies to the whole section. A section with no heading and no action renders with no header. | Change LAY-15, LAY-16 | [section] |
| POS-BLK-08 | review | Do not set heading levels yourself. Nested sections adjust them. | New | [heading], [section] |
| POS-BLK-09 | review | Headings are specific ("Transaction summary", not "Details") and short, because headings do not truncate. | Carry CON-05 | [heading] |
| POS-BLK-10 | review | Use `s-divider` sparingly. In dense screens use space or type weight to separate. | New | [divider] |
| POS-BLK-11 | review | Spacing uses the keywords `small`, `base`, `large`. Start with `base` in `s-stack`. Use pixels only for exact sizes. | Change LAY-12 | [box], [stack] |
| POS-BLK-12 | review | `s-stack` direction `block` for forms and vertical groups, `inline` for button rows. `inline` wraps, `block` does not. | New | [stack] |
| POS-BLK-13 | review | Keep one density on a screen. | Carry LAY-13 | [box], [stack] |
| POS-BLK-14 | review | `s-scroll-box` is for content that really overflows. Give it clear dimensions. It scrolls vertically only. | New | [scroll-box] |
| POS-BLK-15 | lint | To put an icon or badge beside text, use an inline `s-stack` with `alignItems="center"`. Never nest `s-icon` or `s-badge` inside `s-text`. | New | [text] |
| POS-BLK-16 | review | Use the same components in the same places across screens. | Carry ACT-07 | [comp-overview] |

## Lists

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-LST-01 | review | Use `s-pos-list` for long or growing lists. `s-scroll-box` renders every item and costs far more memory. | New | [pos-list], [scroll-box], [perf] |
| POS-LST-02 | lint | Every row has a unique string `id` that stays the same across updates. Convert numeric IDs with `toString()`. | New | [pos-list] |
| POS-LST-03 | lint | Define item templates once, at the top of the file, outside the component. | New | [pos-list] |
| POS-LST-04 | review | Put display-ready strings in rows. Format dates and prices first. | New | [pos-list] |
| POS-LST-05 | lint | Keep rows flat. Use `bind:` for booleans, numbers and arrays. A string `"false"` is truthy. | New | [pos-list] |
| POS-LST-06 | lint | Heading, divider and total rows use `type="text"`, so they are not announced as buttons. | New | [pos-list] |
| POS-LST-07 | review | A page-level heading sits outside the list. Use the `header` slot for a heading, search field or banner that should scroll with the rows. | New | [pos-list] |
| POS-LST-08 | review | Do not put a long list inside a scroll box. | New | [pos-list] |
| POS-LST-09 | lint | Ignore `loadmore` while a request is running or after the last page. Set `loadingMore` so POS shows its progress indicator. | New | [pos-list] |
| POS-LST-10 | review | `rowclick` and `loadmore` errors are not reported by POS. Catch and show them yourself. | New | [pos-list] |
| POS-LST-11 | review | A row is one button or static content. Nothing inside a row is separately tappable. Change a switch by changing the row data. | Change ACT-13 | [pos-list] |
| POS-LST-12 | review | Paginate large data sets with cursor pagination and a sensible page size. | Carry TAB-07 | [perf], [a-search] |
| POS-LST-13 | review | `s-pos-list` needs POS 11.17.0 or later. Check the version before you use it. | New | [pos-list] |

## Forms and fields

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-FRM-01 | review | Field labels are specific ("Receipt email address", "Product name"), not "Email". | Carry FRM-12 | [email-field], [text-field], [text-area] |
| POS-FRM-02 | review | Use `details` for context and limits: "Enter a quantity between 1 and 999", "Required for digital receipts". | Carry FRM-17 | [number-field], [email-field], [date-field] |
| POS-FRM-03 | review | Error messages tell the person how to fix the input, set through the `error` property. | Carry FRM-10, ERR-17 | [email-field], [date-field] |
| POS-FRM-04 | review | `required` does not show an error by itself. Show the empty-field error yourself. The email field does not validate either. | Carry FRM-11 | [text-field], [email-field] |
| POS-FRM-05 | review | Near `maxLength`, show the characters left in `details`. | New | [text-field], [text-area] |
| POS-FRM-06 | lint | Number field: `stepper` for quantities, none for prices and large values. Input mode `decimal` for prices and measures, `numeric` for counts. | New | [number-field] |
| POS-FRM-07 | lint | Text area rows: 2 to 3 for short notes, 4 to 6 for descriptions, more for long text. | New | [text-area] |
| POS-FRM-08 | review | Pick the date control by context. Date field: labelled, opens a picker, no typing. Date picker: calendar context. Date spinner: tight space or nearby dates. Leave room so the on-screen keyboard does not cover the picker. | New | [date-field], [date-picker], [date-spinner] |
| POS-FRM-09 | lint | Time values are `HH:mm:ss` with leading zeros. An invalid value resets to empty. | New | [time-field], [time-picker] |
| POS-FRM-10 | review | Choice list: single selection for exclusive options, `multiple` for several. Keep labels short. | New | [choice-list] |
| POS-FRM-11 | review | `s-switch` is for settings that apply the moment it is flipped, with no confirm step. Label it, and say why when it is disabled. | Change FRM-01 | [switch] |
| POS-FRM-12 | review | `s-search-field` filters one list or section. It is not global search. Placeholder is `Search {items}`. | Carry WRD-09, WRD-10 | [search-field] |
| POS-FRM-13 | review | Search: `input` event to filter as the person types, `change` for costly work. Debounce calls. When the field is cleared, reset the filter. | New | [search-field], [a-search] |
| POS-FRM-14 | lint | A field `accessory` slot holds one text-only button or clickable. | New | [text-field] |
| POS-FRM-15 | review | Give first-time hints for spinner-style pickers. | New | [date-spinner] |

## Feedback: banners, toasts, badges, loading, empty, errors

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-FDB-01 | review | Show one banner at a time. Rank by importance. | Change ERR-12 | [banner] |
| POS-FDB-02 | review | Banner tone by meaning: `critical` for errors that need action now, `warning` for important notices, `success` for confirmations, `info` for general information. | Carry ERR-07, ERR-08, ERR-09, ERR-10 | [banner] |
| POS-FDB-03 | review | Banner heading is brief. If action is needed, put it in the `primary-action` slot. | Carry ERR-13 | [banner] |
| POS-FDB-04 | review | Banners are for messages that stay. Use a toast for brief ones. | Carry ERR-01 | [banner], [a-toast] |
| POS-FDB-05 | review | Toasts are brief, plain text only (no links, formatting or buttons), and used for important feedback only. Never show several at once. Queue or space them. | Change ERR-11 | [a-toast] |
| POS-FDB-06 | review | Shopify allows a toast for an error ("confirm actions, explain errors") and for connectivity status. Phase one bans error toasts. See the open questions. | Change ERR-04 | [a-toast] |
| POS-FDB-07 | review | Confirmations and errors name the object: "Order #1001 updated", "Loyalty points updated for Jane Doe", "10% discount applied to Blue Sweater (Large)". | Carry ERR-17 | [t-order], [t-customer], [t-cart] |
| POS-FDB-08 | review | Say what failed and how to fix it. For hardware, give the step: "Cash drawer not responding. Check hardware connections and try again." No generic errors. | Carry ERR-03, ERR-17 | [t-register], [t-order] |
| POS-FDB-09 | review | Show a function that is not available as a disabled control, a modal message or error text that explains the next step. | Carry ACT-11 | [t-home], [t-cart] |
| POS-FDB-10 | review | `s-badge`: status only, a word or short phrase, next to what it describes, never tappable. | Carry TAB-12, TAB-13 | [badge] |
| POS-FDB-11 | review | Badge tone: `success` positive, `critical` urgent, `warning` needs attention, `info` neutral. Badge and text also accept `caution` and `neutral`. | Carry VIS-03 to VIS-07 | [badge], [text] |
| POS-FDB-12 | lint | Badge text is plain text. It may truncate, so keep it short. | New | [badge] |
| POS-FDB-13 | review | `s-spinner` for async waits, with an `accessibilityLabel` that says what loads. Put it where the content will appear. One spinner per screen. | Carry WRD-01, WRD-02 | [spinner] |
| POS-FDB-14 | review | For waits of more than a few seconds, show a status message, not only a spinner. | New | [spinner], [modal] |
| POS-FDB-15 | review | Every network request has a loading state, error handling, a timeout and a fallback. | Carry WRD-06 | [perf] |
| POS-FDB-16 | review | `s-empty-state`: for no results, empty lists, first use and no data. Heading and subheading say what is missing and what to do. `primary-action` for the fix. | Carry EMP-01 to EMP-04 | [empty-state] |
| POS-FDB-17 | lint | The empty state graphic is `s-icon` with type `alert-circle`, `search`, `info` or `circle-info`. Nothing else. | Change EMP-05 | [empty-state] |
| POS-FDB-18 | review | Different empty copy for "nothing yet" and "filter matched nothing". | Carry EMP-04, WRD-21 | [empty-state] |
| POS-FDB-19 | review | Show a loading state and handle a failed load for images. Optimise size. | New | [image] |
| POS-FDB-20 | review | Cash drawer: the API cannot confirm the drawer opened. Say "Cash drawer open requested", not "opened". | New | [a-cash] |
| POS-FDB-21 | review | Show progress in a modal for long jobs such as imports or sync. | New | [modal], [a-toast] |

## Copy

Shopify publishes no POS content guidelines. The rows below are the copy rules POS pages state themselves. The admin copy rules are inferred to carry (see the table in the next section).

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-CPY-01 | review | Label tiles, buttons, menu items, modals and blocks with what will happen. Avoid generic names ("Options", "App", "Tools"). | Carry CON-04 | [t-home], [t-order], [t-register] |
| POS-CPY-02 | review | Name the specific object when the screen has one ("this order", the item name, the customer). | New | [t-cart], [t-order] |
| POS-CPY-03 | review | Search placeholder: `Search {items}`, for example "Search products". | Carry WRD-10 | [search-field] |
| POS-CPY-04 | review | Show only the data that is needed, and explain any data you collect or process. | Carry FRM-17 | [t-customer], [t-order], [t-product] |
| POS-CPY-05 | lint | All strings go through `translate()` and locale files. No HTML in translations. Plural keys: pass a numeric `count` and define every plural form for the locale. | Change GRM-28 | [loc] |
| POS-CPY-06 | review | Do not write phrases that depend on a numeric range ("5 to 10 left"). Shopify cannot localise them. | New | [loc] |
| POS-CPY-07 | lint | Format numbers, dates and plurals with `Intl.NumberFormat`, `Intl.DateTimeFormat` or `Intl.PluralRules` only. | Change GRM-28 | [loc] |
| POS-CPY-08 | review | Locale fallback order is: POS app locale, its language, shop locale, its language, the extension default. Always ship a default locale file. | New | [loc], [a-locale] |
| POS-CPY-09 | review | Casing is unresolved. Shopify's POS examples mix sentence case ("Update loyalty tier") and Title Case ("Customer Contact Information", "Product Name", "Fulfillment Status"). No POS page states a rule. See the open questions. | Carry GRM-02 (inferred) | [heading], [text-field], [t-order] |
| POS-CPY-10 | review | Success messages in Shopify's POS examples say "successfully" ("Draft order #1001 completed successfully"). Phase one VOI-10 bans it. See the open questions. | Change VOI-10 | [t-draft], [t-order] |

## Visual

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-VIS-01 | review | Text `tone` carries meaning: `success` good, `warning` or `critical` alerts, `info` help, `auto` neutral. `subdued` for secondary text. | Carry VIS-02 to VIS-08 | [text] |
| POS-VIS-02 | review | `type` gives meaning: `strong` for emphasis, `small` for secondary, `generic` for body. | Carry VIS-10 | [text] |
| POS-VIS-03 | lint | No raw colours, no CSS. Style through component properties and keywords only. | Change DES-35 | [comp-overview] |
| POS-VIS-04 | review | Icons are recognisable (`search`, `cart`, `settings`). Pair an uncommon icon with text. Size by context. | Carry VIS-13 | [icon] |
| POS-VIS-05 | lint | Icon `type` is a name from the POS icon catalog. | New | [icon] |
| POS-VIS-06 | review | An interactive icon or image sits inside `s-button` or `s-clickable`. | New | [icon], [image] |
| POS-VIS-07 | review | Images: `inlineSize="fill"` for responsive, `objectFit` chosen on purpose (`contain` shows all, `cover` crops). Large images hurt speed. | New | [image] |
| POS-VIS-08 | review | `s-image` has `alt` text. | Carry ACC-06 | [image] |
| POS-VIS-09 | review | Use `s-*` components and padding keywords. Do not rebuild a native component. | Carry DES-36, VIS-01 | [comp-overview], [box] |
| POS-VIS-10 | review | In a group, all items have an icon or none do. | Carry VIS-12 | [icon] |

## Accessibility

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-ACC-01 | lint | `s-spinner` has an `accessibilityLabel` unless text beside it names the work. | Carry WRD-01 | [spinner] |
| POS-ACC-02 | lint | `s-switch` has a `label`. Add `accessibilityLabel` when the label lacks context. | Carry ACC-05 | [switch] |
| POS-ACC-03 | lint | `s-link` with only an icon, or too little text, has an `accessibilityLabel`. | Carry ACC-04 | [link] |
| POS-ACC-04 | review | Field `details` text is read by screen readers. Put the constraint there, not only in a placeholder. | Carry ACC-05 | [text-field], [switch] |
| POS-ACC-05 | review | `s-clickable` gives no keyboard support beyond click. Treat keyboard use as unverified for custom controls. | Change ACC-01 | [clickable] |

## Performance

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-PRF-01 | measure | Operations respond in under 2 seconds, even complex ones, with realistic data. | Change BFS-01 to BFS-03 | [perf] |
| POS-PRF-02 | review | Test on tablets (iOS and Android, several sizes), on phones (high and entry level) and on older hardware. | New | [perf] |
| POS-PRF-03 | review | Test with a realistic catalogue, many orders, and products with many variants and options. | Carry DES-11 | [perf] |
| POS-PRF-04 | review | Test alongside other POS extensions. | New | [perf] |
| POS-PRF-05 | measure | Watch memory. In Chrome DevTools, a pause means the extension is near the memory limit. | New | [perf] |
| POS-PRF-06 | review | Lazy load what is not visible. Release resources. Keep intervals, subscriptions and effects to a minimum. | New | [perf] |
| POS-PRF-07 | review | Batch work: `bulkCartUpdate`, `bulkSetLineItemDiscounts`, `bulkAddLineItemProperties`. No chains of dependent requests. | New | [perf], [a-cart] |
| POS-PRF-08 | review | Cache. Use stale-while-revalidate for slow-changing data. Debounce or throttle noisy subscriptions. | New | [perf] |
| POS-PRF-09 | review | Cancel async work on unmount. Do not track one async job with several state variables. | New | [perf] |
| POS-PRF-10 | review | Defer non-essential start-up work. Load progressively. Keep dependencies small. | New | [perf] |
| POS-PRF-11 | review | Core features still work on entry-level hardware, even if extras are simplified. | New | [perf] |
| POS-PRF-12 | review | Clear cached data when it is no longer needed. | New | [perf] |

## Offline and connectivity

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-OFF-01 | review | Set `runs_offline = true` for workflows staff need during an outage. Direct API access and app authentication do not work offline. | New | [ref] |
| POS-OFF-02 | lint | Offline mode works only on listed targets and APIs (Storage, Locale, Toast, Connectivity, Device, Scanner, Navigation, Action, PinPad, Cash Drawer, Camera). Not on customer details or draft order details targets. | New | [ref] |
| POS-OFF-03 | review | Use the Connectivity API. When the network is down, say which features are unavailable and what to do next. | New | [a-conn], [ref] |
| POS-OFF-04 | review | Queue non-critical work to sync later, or say plainly that the feature needs a network. | New | [a-conn], [t-register] |
| POS-OFF-05 | review | The Embed preview and any remote content need the network. | New | [embed] |
| POS-OFF-06 | review | Connectivity status means internet reachable only. It says nothing about speed. | New | [a-conn] |
| POS-OFF-07 | lint | Offline mode needs POS 11.0 and Shopify CLI 3.92.0 or later. | New | [ref] |

## Hardware and platform behaviour

These are engineering rules about API behaviour. They are on the page because Shopify words them as best practices. I suggest #31 or an agent skill takes them, not the Polish rule files.

| ID | Check | Rule | Phase one | Source |
| - | - | - | - | - |
| POS-HWR-01 | review | Camera: show loading, then a clear success or error. Handle cancel, no camera and denied permission. Only one capture at a time. | New | [a-cam] |
| POS-HWR-02 | review | Scanner: ignore a repeated scan, unsubscribe on cleanup, hide the camera before showing results, and tell the person when a code is invalid. | New | [a-scan] |
| POS-HWR-03 | review | Cash drawer: check authorisation before a non-sale open, log each open, handle no drawer connected, and do not open twice in quick succession. | New | [a-cash], [t-register] |
| POS-HWR-04 | review | Printing: choose HTML for rich output. Check `printer.connected`. Show a fallback when there is no printer. PDF is not supported on Android. Receipt printers need the Printing API. | New | [a-print], [a-printing], [embed] |
| POS-HWR-05 | review | PIN pad: check the PIN on your server, give clear errors, allow retry. | New | [a-pin] |
| POS-HWR-06 | review | Session: treat an empty session token as a failure and give a fallback. Read `staffMember` from the live signal because it changes when staff switch. | New | [a-session] |
| POS-HWR-07 | review | Storage: no secrets. Keep to 100 entries, about 1 MB a value. One writer per key. Data clears after 30 days without a write. | New | [a-storage] |
| POS-HWR-08 | lint | No secrets or tokens in extension code. The bundle ships to devices. | New | [ref], [build] |

## Where POS disagrees with phase one

| Phase one rule | What POS says | Source | What I suggest |
| - | - | - | - |
| ERR-04 and WRD-08: no error in a toast, except persistent ones | The Toast API lists "Error display" and "explain errors" as uses. | [a-toast] | Allow a toast for a quick, non-blocking error. Anything staff must act on goes in a banner or modal. Ask Hasham. |
| ERR-11: toast three words or fewer, top centre | POS says "brief" and plain text. No word limit, no position. | [a-toast] | Keep "short, plain text". Drop the word count and position for POS. |
| ERR-12: do not stack banners | POS says "one banner at a time", rank by importance. | [banner] | Use the stricter POS rule. |
| VOI-10: do not say "successfully" | POS examples say "completed successfully" and "updated successfully". | [t-order], [t-draft] | Keep VOI-10. The POS lines are examples, not rules. Ask Hasham. |
| GRM-02: sentence case | POS examples mix Title Case and sentence case. | [heading], [t-order] | Keep sentence case. Ask Hasham. |
| GRM-15: no spaced dashes | POS examples use "Unable to process - customer payment failed". | [t-draft] | Keep GRM-15. |
| ACT-10: icon-only buttons need `accessibilityLabel` | `s-button` is text only and has no such property. | [button] | Replace with POS-ACT-10, and test how `s-clickable` with an icon is announced. |
| EMP-07: block extension needs an empty state | `s-empty-state` is not available in block targets. | [t-product] | Replace with POS-BLK-06. |
| ACC-08: touch targets 44 by 44 px on primary controls | POS: all interactive elements, with 8 px gaps. | [perf] | Use the POS version (POS-TCH-01, POS-TCH-02). |

## Phase one rules that carry, change or do not apply

This table says what to do with each phase one group. "Carry (inferred)" means Shopify says nothing for POS, so the admin rule stands as the only rule.

| Phase one group | Verdict for POS | Notes |
| - | - | - |
| VOI-01 to VOI-13 (voice and tone) | Carry (inferred) | VOI-10 conflicts with Shopify's POS examples. VOI-01 should say "Shopify POS", not "the admin". |
| CON-01 to CON-07 (content principles) | Carry (inferred) | Copy for fast in-store use is not covered by Shopify. |
| CON-08 to CON-10 (links) | Does not apply | `s-link` has no URL. It only triggers actions. The "Learn more" rule has no POS equivalent. |
| GRM-01 to GRM-27 (grammar and mechanics) | Carry (inferred) | GRM-02 and GRM-15 conflict with POS examples (see above). |
| GRM-28 (let the platform localise) | Change | POS-CPY-05 to POS-CPY-08 replace it. |
| WRD-01 to WRD-08 (loading, saving, toasts) | Carry | WRD-08 follows the toast decision. |
| WRD-09 to WRD-11 (search) | Carry | Matches `Search {items}`. |
| WRD-12 to WRD-20 (filters, sort, saved views, counts) | Does not apply | POS has no filter chips, sort bar, saved views or table. |
| WRD-21 to WRD-25 (empty state copy) | Carry | |
| WRD-26 (reset page on filter) | Carry | For `s-pos-list` with search. |
| ACT-01 to ACT-08, ACT-12 | Change | Page and section allow one action; see POS-MOD-10, POS-BLK-02, POS-BLK-07. |
| ACT-09, ACT-11, ACT-14 | Carry | |
| ACT-10 | Change | See POS-ACT-10. |
| ACT-13, ACT-15 (row actions, support CTAs) | Does not apply | No table. A list row is one button. |
| TAB-01 to TAB-11, TAB-14 (tables) | Does not apply | POS has no table component. `s-pos-list` is the nearest. |
| TAB-12, TAB-13 (badges) | Carry | See POS-FDB-10. |
| TAB-15 (lists copy) | Carry (inferred) | |
| FRM-01 to FRM-04 (save bar) | Does not apply | No save bar in the POS component list. Unverified whether POS has any save pattern. |
| FRM-05 to FRM-08, FRM-10 to FRM-12, FRM-14 to FRM-17 | Carry | |
| FRM-09, FRM-13 (settings template, address form) | Does not apply | |
| ERR-01 to ERR-03, ERR-05 to ERR-10, ERR-13 to ERR-20 | Carry | |
| ERR-04, ERR-11, ERR-12 | Change | See the table above. |
| EMP-01 to EMP-04, EMP-06, EMP-09 | Carry | |
| EMP-05 | Change | Graphic is one of four icons. |
| EMP-07, EMP-08 | Change, Does not apply | EMP-07 see POS-BLK-06. EMP-08 uses the admin Intents API. |
| ONB-01 to ONB-11 (onboarding) | Does not apply | No POS onboarding surface in the extension targets. Onboarding lives in App Home. Deep links to the POS editor exist for setup guides ([deep-link]). |
| HOM-01 to HOM-09 (app home page) | Does not apply | |
| LAY-01 to LAY-05, LAY-07 to LAY-11, LAY-14, LAY-21, LAY-24 to LAY-29 | Does not apply | Admin page chrome, width, cards, app nav, app window. |
| LAY-06, LAY-13, LAY-15 to LAY-17, LAY-19, LAY-20, LAY-22, LAY-23 | Carry | |
| LAY-12, LAY-18, LAY-30, LAY-31 | Change | Spacing keywords, list rows, modal slots, big forms. |
| DES-01 to DES-09, DES-14 to DES-34 (motion, CSS, Base UI, Tailwind, libraries) | Does not apply | POS components are native. No CSS or animation is available to extensions. |
| DES-10, DES-12 | Carry in part | Layout shift: update the tile immediately. Headings do not truncate; badges may. |
| DES-11, DES-13, DES-35, DES-36 | Carry, carry, change, carry | DES-35 becomes POS-VIS-03. |
| VIS-01 to VIS-08, VIS-10 to VIS-13 | Carry | Tone names differ slightly. |
| VIS-09 (contrast) | Does not apply | Colour comes from native tones. Unverified whether POS tones meet 4.5:1. |
| VIS-14 to VIS-18 (brand, app icon) | Does not apply | |
| ACC-01 to ACC-10 | Change | See POS-ACC and POS-TCH. ACC-02, ACC-03, ACC-07, ACC-09, ACC-10 do not apply (no HTML, native modals). |
| TRU-03, TRU-04 | Carry (inferred) | No POS statement on promotions. |
| TRU-01, TRU-02, TRU-05 to TRU-10 | Does not apply or unverified | Shopify says nothing for POS. |
| BFS-01 to BFS-12 (Built for Shopify) | Does not apply | The requirements do not mention POS UI extensions. Unverified whether a POS-only app is reviewed against them. |

## Gaps: topics in the ticket with no Shopify guidance

I found no Shopify guidance on these. I did not make rules up.

- Voice, tone, grammar and mechanics for POS. No POS page exists.
- Error copy format for POS beyond the examples above.
- Typography and colour choices. POS components are native and set their own.
- Screen layout grids or breakpoints for tablet versus phone.
- Rules for the receipt, customer display and smart grid editor. Only deep links exist.
- Any limit on how many tiles, blocks or menu items an app may add, beyond one per extension per target.
- Time limits or speeds for tiles and toasts. The only time number is 2 seconds for operations.

## Open questions for Hasham

1. Shopify gives no copy rules for POS. Should POS copy follow the admin rules (sentence case, no "successfully", no spaced dashes), or copy Shopify's POS examples? I would follow the admin rules. The POS examples are inconsistent and are not stated as rules.
2. Error toasts. The admin rule says never. The POS Toast API says they are fine. I would allow a toast for a quick non-blocking error and require a banner or modal for anything staff must act on, because staff are mid-sale. This is your call.
3. A POS block cannot show a spinner, banner or empty state. Do you want a rule that loading and empty states in blocks are plain text, or a rule that anything with a loading state moves to a modal? I would pick plain text.
4. Should the hardware, offline and performance rules sit in Polish, or only the design and copy rules? I would keep touch targets, performance and offline in Polish and give the API rules to ticket #31 and the agent skill.
5. Is a POS-only app reviewed against Built for Shopify? The requirements do not mention POS extensions. If you know, I can drop or keep the BFS question.

## Counts

| Group | Rules | Lint | Review | Measure |
| - | - | - | - | - |
| Targets and structure (TGT) | 10 | 5 | 4 | 1 |
| Tiles (TIL) | 6 | 1 | 5 | 0 |
| Actions (ACT) | 11 | 4 | 7 | 0 |
| Touch and device (TCH) | 7 | 1 | 4 | 2 |
| Modals and pages (MOD) | 15 | 3 | 12 | 0 |
| Navigation (NAV) | 5 | 1 | 4 | 0 |
| Blocks, sections, layout (BLK) | 16 | 2 | 14 | 0 |
| Lists (LST) | 13 | 5 | 8 | 0 |
| Forms (FRM) | 15 | 4 | 11 | 0 |
| Feedback (FDB) | 21 | 2 | 19 | 0 |
| Copy (CPY) | 10 | 2 | 8 | 0 |
| Visual (VIS) | 10 | 2 | 8 | 0 |
| Accessibility (ACC) | 5 | 3 | 2 | 0 |
| Performance (PRF) | 12 | 0 | 10 | 2 |
| Offline (OFF) | 7 | 2 | 5 | 0 |
| Hardware (HWR) | 8 | 1 | 7 | 0 |
| Total | 171 | 38 | 128 | 5 |

Of the 171, 144 are design, layout, copy and feedback rules. The 19 performance and offline rules and the 8 hardware rules are engineering behaviour. 77 carry or change a phase one rule by ID, and 94 are new to POS.

## What I could not verify

- The Shopify Dev MCP was not available. I read the shopify.dev pages as Markdown and cross-checked the Shopify AI Toolkit POS skill, which only wraps the same docs.
- The POS Figma UI kit. It is an external file. I did not open it.
- How the page back button works, how `s-clickable` with an icon is announced, and whether native POS tones meet contrast 4.5:1. The docs do not say.
- Whether Built for Shopify applies to POS UI extensions.
- No device testing. Everything is from documentation.
- Shopify's `ui-extensions` repo holds the source of these docs. I found no separate POS guideline files in it.
- The POS list component needs POS 11.17.0 or later. Web components need POS 10.19 or later. The docs do not give a minimum for every component.

## Sources

All pages read on 2026-12-11. Append `.md` to any URL for the Markdown version.

[ref]: https://shopify.dev/docs/api/pos-ui-extensions/latest
[build]: https://shopify.dev/docs/apps/build/pos
[perf]: https://shopify.dev/docs/apps/build/performance/point-of-sale
[loc]: https://shopify.dev/docs/apps/build/pos/localization
[deep-link]: https://shopify.dev/docs/apps/build/pos/deep-linking
[comp-overview]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components
[tile]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/tile
[button]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/button
[clickable]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/clickable
[link]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/link
[badge]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/badge
[banner]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/banner
[modal]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/modal
[spinner]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/spinner
[empty-state]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/empty-state
[heading]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/heading
[page]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/page
[pos-block]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-block
[pos-list]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list
[scroll-box]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/scroll-box
[section]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/section
[stack]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/stack
[tabs]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/tabs
[text]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/text
[box]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/box
[divider]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/divider
[icon]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/icon
[image]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/image
[embed]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/embed
[choice-list]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/choice-list
[date-field]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/date-field
[date-picker]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/date-picker
[date-spinner]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/date-spinner
[email-field]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/email-field
[number-field]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/number-field
[search-field]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/search-field
[switch]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/switch
[text-area]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/text-area
[text-field]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/text-field
[time-field]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/time-field
[time-picker]: https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/time-picker
[t-home]: https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/home-screen
[t-cart]: https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/cart-details
[t-customer]: https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/customer-details
[t-draft]: https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/draft-order-details
[t-order]: https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/order-details
[t-product]: https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/product-details
[t-register]: https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/register-details
[t-bg]: https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/app-background
[a-action]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/action-api
[a-toast]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/toast-api
[a-locale]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/locale-api
[a-search]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/product-search-api
[a-session]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/session-api
[a-nav]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/navigation-api
[a-conn]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/connectivity-api
[a-scan]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/scanner-api
[a-cam]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/camera-api
[a-cash]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/cash-drawer-api
[a-print]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/print-api
[a-printing]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/printing-api
[a-pin]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/pinpad-api
[a-storage]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/storage-api
[a-device]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/device-api
[a-cart]: https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/contextual-apis/cart-api
