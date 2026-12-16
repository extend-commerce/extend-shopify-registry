# POS components rules

Rules for the POS components: buttons, lists, forms, feedback and the rest.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## POS-ACT-01

- Check: lint
- Surfaces: pos
- Rule: Name the action on a button, for example "Save customer" or "Process payment". Never use "OK" or "Submit" alone.
- Reason: Shopify's POS button page says so. Read the source for the original wording.
- Source: [Button](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/button)

## POS-ACT-02

- Check: review
- Surfaces: pos
- Rule: Mark the main action primary and the supporting actions secondary. Give an action that destroys something the critical tone.
- Reason: Shopify's POS button page says so. Read the source for the original wording.
- Source: [Button](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/button)

## POS-ACT-03

- Check: review
- Surfaces: pos
- Rule: Group related actions. Keep a destructive action apart from the others, so a tap cannot hit it by mistake.
- Reason: Shopify's POS button page says so. Read the source for the original wording.
- Source: [Button](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/button)

## POS-ACT-04

- Check: lint
- Surfaces: pos
- Rule: Set loading on a button while its work runs. Loading also disables the button, which stops a double tap from submitting twice.
- Reason: Shopify's POS button page says so. Read the source for the original wording.
- Source: [Button](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/button)

## POS-ACT-05

- Check: lint
- Surfaces: pos
- Rule: Put plain text in a button and nothing else. Do not nest components inside it.
- Reason: Shopify's POS button page says so. Read the source for the original wording.
- Source: [Button](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/button)

## POS-ACT-06

- Check: review
- Surfaces: pos
- Rule: Use s-button for primary and critical actions, s-link for light actions inside text, and s-clickable only for a custom tappable area.
- Reason: Shopify's POS link page and POS clickable page say so. Read the source for the original wording.
- Source: [Link](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/link), [Clickable](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/clickable)

## POS-ACT-07

- Check: review
- Surfaces: pos
- Rule: Wrap only static content in s-clickable: text, an image or an icon. Give it your own focus, pressed and disabled looks, because the content inside stays focusable when the clickable is disabled.
- Reason: Shopify's POS clickable page says so. Read the source for the original wording.
- Source: [Clickable](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/clickable)

## POS-ACT-08

- Check: lint
- Surfaces: pos
- Rule: Open and close a modal with a button's command (--show, --hide or --toggle) and set commandFor to the modal's id.
- Reason: Shopify's POS button page and POS modal page say so. Read the source for the original wording.
- Source: [Button](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/button), [Modal](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/modal)

## POS-ACT-09

- Check: review
- Surfaces: pos
- Rule: Name a menu item for what it does to this object, for example "Update loyalty tier", "Open cash drawer" or "Add tracking number". Never "Customer app" or "Register tools".
- Reason: Shopify's POS customer details targets page, POS register details targets page and POS order details targets page say so. Read the source for the original wording.
- Source: [Customer details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/customer-details), [Register details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/register-details), [Order details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/order-details)

## POS-ACT-10

- Check: review
- Surfaces: pos
- Rule: Give an icon-only control an accessible name. s-button takes text only and has no accessibilityLabel, so do not build an icon-only button. How a screen reader announces an icon inside s-clickable is unverified, so test it on a device.
- Reason: Shopify's POS button page, POS icon page and POS clickable page say so. Read the source for the original wording.
- Source: [Button](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/button), [Icon](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/icon), [Clickable](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/clickable)

## POS-ACT-11

- Check: review
- Surfaces: pos
- Rule: Keep the primary action apart from unrelated actions.
- Reason: Shopify says nothing for POS. This is Polish's call, taken from admin rule ACT-12.
- Source: [Button](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/button)

## POS-BLK-01

- Check: review
- Surfaces: pos
- Rule: Wrap block content in s-pos-block and give it a short, specific heading. With no heading, POS shows the extension description, so write that description as if it were the heading.
- Reason: Shopify's POS block page says so. Read the source for the original wording.
- Source: [POS block](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-block)

## POS-BLK-02

- Check: lint
- Surfaces: pos
- Rule: Give a block one secondary action.
- Reason: Shopify's POS block page says so. Read the source for the original wording.
- Source: [POS block](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-block)

## POS-BLK-03

- Check: review
- Surfaces: pos
- Rule: Show only the actions that fit the block's own content, so the block does not crowd the native screen.
- Reason: Shopify's POS block page says so. Read the source for the original wording.
- Source: [POS block](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-block)

## POS-BLK-04

- Check: review
- Surfaces: pos
- Rule: Use a block to show status and the facts behind a decision, such as tier, points, "Low stock: 5 left" or eligibility. Keep the data current and clearly labelled.
- Reason: Shopify's POS customer details targets page, POS product details targets page and POS register details targets page say so. Read the source for the original wording.
- Source: [Customer details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/customer-details), [Product details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/product-details), [Register details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/register-details)

## POS-BLK-05

- Check: review
- Surfaces: pos
- Rule: On a line item screen, show which item it is: title, variant and any discount applied.
- Reason: Shopify's POS cart details targets page says so. Read the source for the original wording.
- Source: [Cart details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/cart-details)

## POS-BLK-06

- Check: review
- Surfaces: pos
- Rule: Do not use s-spinner, s-banner, s-empty-state or s-pos-list in a block, because a block target does not allow them. Build loading and empty states from text, icon and section, or move the work into a modal.
- Reason: Shopify's POS product details targets page and POS web components overview say so. Read the source for the original wording.
- Source: [Product details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/product-details), [POS web components](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components)

## POS-BLK-07

- Check: review
- Surfaces: pos
- Rule: Give s-section a descriptive heading and at most one button in its secondary-actions slot, which applies to the whole section. A section with no heading and no action shows no header.
- Reason: Shopify's POS section page says so. Read the source for the original wording.
- Source: [Section](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/section)

## POS-BLK-08

- Check: review
- Surfaces: pos
- Rule: Leave heading levels to POS. Nested sections adjust them.
- Reason: Shopify's POS heading page and POS section page say so. Read the source for the original wording.
- Source: [Heading](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/heading), [Section](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/section)

## POS-BLK-09

- Check: review
- Surfaces: pos
- Rule: Write headings that are specific and short, such as "Transaction summary" and not "Details". Headings do not truncate.
- Reason: Shopify's POS heading page says so. Read the source for the original wording.
- Source: [Heading](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/heading)

## POS-BLK-10

- Check: review
- Surfaces: pos
- Rule: Use s-divider sparingly. On a dense screen, separate with space or type weight.
- Reason: Shopify's POS divider page says so. Read the source for the original wording.
- Source: [Divider](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/divider)

## POS-BLK-11

- Check: review
- Surfaces: pos
- Rule: Space with the keywords small, base and large, and start with base in s-stack. Use pixels only for an exact size.
- Reason: Shopify's POS box page and POS stack page say so. Read the source for the original wording.
- Source: [Box](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/box), [Stack](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/stack)

## POS-BLK-12

- Check: review
- Surfaces: pos
- Rule: Use s-stack direction block for forms and vertical groups, and inline for a row of buttons. Inline wraps and block does not.
- Reason: Shopify's POS stack page says so. Read the source for the original wording.
- Source: [Stack](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/stack)

## POS-BLK-13

- Check: review
- Surfaces: pos
- Rule: Keep one density on a screen.
- Reason: Shopify says nothing for POS. This is Polish's call, taken from admin rule LAY-13.
- Source: [Box](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/box), [Stack](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/stack)

## POS-BLK-14

- Check: review
- Surfaces: pos
- Rule: Use s-scroll-box only for content that really overflows, and give it clear dimensions. It scrolls vertically only.
- Reason: Shopify's POS scroll box page says so. Read the source for the original wording.
- Source: [Scroll box](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/scroll-box)

## POS-BLK-15

- Check: lint
- Surfaces: pos
- Rule: To put an icon or a badge beside text, use an inline s-stack with alignItems center. Never nest s-icon or s-badge inside s-text.
- Reason: Shopify's POS text page says so. Read the source for the original wording.
- Source: [Text](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/text)

## POS-BLK-16

- Check: review
- Surfaces: pos
- Rule: Use the same component for the same job on every screen.
- Reason: Shopify says nothing for POS. This is Polish's call, taken from admin rule ACT-07.
- Source: [POS web components](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components)

## POS-LST-01

- Check: review
- Surfaces: pos
- Rule: Use s-pos-list for a long or growing list. s-scroll-box renders every item, so it costs far more memory.
- Reason: Shopify's POS list page, POS scroll box page and POS performance page say so. Read the source for the original wording.
- Source: [POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list), [Scroll box](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/scroll-box), [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-LST-02

- Check: review
- Surfaces: pos
- Rule: Give every row a unique string id that stays the same across updates. Convert a numeric id with toString().
- Reason: Shopify's POS list page says so. Read the source for the original wording.
- Source: [POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list)

## POS-LST-03

- Check: review
- Surfaces: pos
- Rule: Define the row templates once, at the top of the file and outside the component.
- Reason: Shopify's POS list page says so. Read the source for the original wording.
- Source: [POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list)

## POS-LST-04

- Check: review
- Surfaces: pos
- Rule: Put display-ready strings in rows. Format dates and prices before you pass them in.
- Reason: Shopify's POS list page says so. Read the source for the original wording.
- Source: [POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list)

## POS-LST-05

- Check: review
- Surfaces: pos
- Rule: Keep rows flat. Use bind: for booleans, numbers and arrays, because the string "false" is truthy.
- Reason: Shopify's POS list page says so. Read the source for the original wording.
- Source: [POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list)

## POS-LST-06

- Check: review
- Surfaces: pos
- Rule: Give heading, divider and total rows type text, so they are not announced as buttons.
- Reason: Shopify's POS list page says so. Read the source for the original wording.
- Source: [POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list)

## POS-LST-07

- Check: review
- Surfaces: pos
- Rule: Keep a page-level heading outside the list. Use the header slot for a heading, search field or banner that should scroll with the rows.
- Reason: Shopify's POS list page says so. Read the source for the original wording.
- Source: [POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list)

## POS-LST-08

- Check: review
- Surfaces: pos
- Rule: Do not put a long list inside a scroll box.
- Reason: Shopify's POS list page says so. Read the source for the original wording.
- Source: [POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list)

## POS-LST-09

- Check: review
- Surfaces: pos
- Rule: Ignore loadmore while a request runs and after the last page. Set loadingMore so POS shows its progress indicator.
- Reason: Shopify's POS list page says so. Read the source for the original wording.
- Source: [POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list)

## POS-LST-10

- Check: review
- Surfaces: pos
- Rule: POS does not report errors from rowclick or loadmore. Catch them and show them yourself.
- Reason: Shopify's POS list page says so. Read the source for the original wording.
- Source: [POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list)

## POS-LST-11

- Check: review
- Surfaces: pos
- Rule: Make a row one button or static content. Nothing inside a row is tappable on its own. To change a switch, change the row data.
- Reason: Shopify's POS list page says so. Read the source for the original wording.
- Source: [POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list)

## POS-LST-12

- Check: review
- Surfaces: pos
- Rule: Page through a large data set with cursor pagination and a sensible page size.
- Reason: Shopify's POS performance page and POS product search API page say so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale), [Product search API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/product-search-api)

## POS-LST-13

- Check: review
- Surfaces: pos
- Rule: s-pos-list needs POS 11.17.0 or later. Check the version before you use it.
- Reason: Shopify's POS list page says so. Read the source for the original wording.
- Source: [POS list](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/pos-list)

## POS-VIS-01

- Check: review
- Surfaces: pos
- Rule: Let text tone carry meaning: success for good news, warning or critical for alerts, info for help and auto for neutral. Use subdued for secondary text.
- Reason: Shopify's POS text page says so. Read the source for the original wording.
- Source: [Text](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/text)

## POS-VIS-02

- Check: review
- Surfaces: pos
- Rule: Let text type carry meaning too: strong for emphasis, small for secondary text and generic for body text.
- Reason: Shopify's POS text page says so. Read the source for the original wording.
- Source: [Text](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/text)

## POS-VIS-03

- Check: lint
- Surfaces: pos
- Rule: Write no CSS and no raw colours. Style only through component properties and keywords.
- Reason: Shopify's POS web components overview says so. Read the source for the original wording.
- Source: [POS web components](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components)

## POS-VIS-04

- Check: review
- Surfaces: pos
- Rule: Pick icons people recognise, such as search, cart and settings. Pair an uncommon icon with text. Size it for its context.
- Reason: Shopify's POS icon page says so. Read the source for the original wording.
- Source: [Icon](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/icon)

## POS-VIS-05

- Check: lint
- Surfaces: pos
- Rule: Use an icon type from the POS icon catalog.
- Reason: Shopify's POS icon page says so. Read the source for the original wording.
- Source: [Icon](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/icon)

## POS-VIS-06

- Check: review
- Surfaces: pos
- Rule: Put an interactive icon or image inside s-button or s-clickable.
- Reason: Shopify's POS icon page and POS image page say so. Read the source for the original wording.
- Source: [Icon](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/icon), [Image](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/image)

## POS-VIS-07

- Check: review
- Surfaces: pos
- Rule: Set inlineSize fill on an image so it responds to the screen, and choose objectFit on purpose: contain shows the whole image and cover crops it. Large images slow the screen.
- Reason: Shopify's POS image page says so. Read the source for the original wording.
- Source: [Image](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/image)

## POS-VIS-08

- Check: review
- Surfaces: pos
- Rule: Give every s-image alt text.
- Reason: Shopify's POS image page says so. Read the source for the original wording.
- Source: [Image](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/image)

## POS-VIS-09

- Check: review
- Surfaces: pos
- Rule: Build with s-* components and padding keywords. Do not rebuild a native component.
- Reason: Shopify's POS web components overview and POS box page say so. Read the source for the original wording.
- Source: [POS web components](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components), [Box](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/box)

## POS-VIS-10

- Check: review
- Surfaces: pos
- Rule: In a group, give every item an icon or none of them.
- Reason: Shopify says nothing for POS. This is Polish's call, taken from admin rule VIS-12.
- Source: [Icon](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/icon)

## POS-ACC-01

- Check: lint
- Surfaces: pos
- Rule: Give s-spinner an accessibilityLabel unless text beside it names the work.
- Reason: Shopify's POS spinner page says so. Read the source for the original wording.
- Source: [Spinner](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/spinner)

## POS-ACC-02

- Check: lint
- Surfaces: pos
- Rule: Give s-switch a label. Add accessibilityLabel when the label alone lacks context.
- Reason: Shopify's POS switch page says so. Read the source for the original wording.
- Source: [Switch](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/switch)

## POS-ACC-03

- Check: lint
- Surfaces: pos
- Rule: Give an s-link that holds only an icon, or too little text, an accessibilityLabel.
- Reason: Shopify's POS link page says so. Read the source for the original wording.
- Source: [Link](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/link)

## POS-ACC-04

- Check: review
- Surfaces: pos
- Rule: Put a field's constraint in its details text, which screen readers read, and not only in a placeholder.
- Reason: Shopify's POS text field page and POS switch page say so. Read the source for the original wording.
- Source: [Text field](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/text-field), [Switch](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/forms/switch)

## POS-ACC-05

- Check: review
- Surfaces: pos
- Rule: s-clickable adds no keyboard support beyond click. Treat keyboard use of a custom control as unverified and test it.
- Reason: Shopify's POS clickable page says so. Read the source for the original wording.
- Source: [Clickable](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/clickable)
