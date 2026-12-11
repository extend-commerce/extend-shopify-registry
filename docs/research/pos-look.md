# What the POS app looks like, and what we can build the previewer from

Research for ticket #32, part of map #27 (Polish phase two: POS). Checked 2026-12-11 against Shopify's docs at `latest` (API version 2026-10) and the `Shopify/ui-extensions` repo, branch `2026-10`, commit `9e33121efd29` (2026-12-08).

## Answer

**There is no official source with exact POS sizes, and the Figma kit is gone.** The docs link to a "Figma UI kit". That link is a 404, and a reply in Shopify's developer forum (January 2026) says there is no public POS Figma library and the old kit was deprecated before the August 2024 release. So the pixel truth has to come from somewhere else.

**The best source is Shopify's own screenshots, and the repo that holds them is MIT licensed.** The public `Shopify/ui-extensions` repo (MIT) holds 88 POS screenshots: 34 default images (one per component example), 34 thumbnails, and 20 full-screen iPad shots of POS targets (home grid, customer, order, product, register, cart line, post-purchase, receipt). They are the same images shown on shopify.dev. The repo also holds the HTML example behind each component image. Because the repo is MIT, we can most likely reuse the images in a public repo. I am not a lawyer, and the screens show Shopify's app UI, so Hasham should confirm (question 2).

**What we can measure from them, and what we cannot.**

| We can measure (reasonably reliable) | We cannot get from any source |
|---|---|
| Colours (flat fills, read straight from pixels) | The spacing keyword scale (`small`, `base`, `large` in px). The types only list names |
| Heights and widths of button, fields, banner, badge, switch, search, tile | Type sizes and weights, and the font. Only inferred |
| Corner radii, in 2x pixels | Pressed, focused, disabled and error states for most components |
| Light surface look of every component except `s-qr-code` | Android look. Every screenshot is iOS |
| Dark home grid and detail screens on iPad | How the phone layout differs from the tablet one, beyond two shots |
| | Device screen sizes and the modal frame size on each device |

**Recommendation.** Build the previewer from the repo screenshots plus the measurements below, and label the preview "approximate" as already decided. Do not claim pixel accuracy. Use the screenshots as the visual reference in a test: for each component, render the stand-in at the docs example and compare it by eye (or by a coarse pixel diff) against the repo image. Treat anything not in the tables below as a guess until someone holds a device.

**Scale warning.** The component screenshots are 1296 by 1200 px. I assume 2 pixels per point. Evidence: the stacked buttons are 96 px tall with a 16 px gap, which is 48 and 8 at 2x, and Shopify's POS page says 8 px between touch targets and 44 px minimum ([POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale.md)). But the scale is not the same in every image. The badge in the stack image is 1.36 times bigger than the badge in the badge image, and the modal buttons are 1.1 times bigger than the page button. So measure each component against something known in the same image, and never mix numbers from two images. Heading sizes are not given below for that reason.

## Evidence

### 1. Sources, ranked

| Source | What it gives | Status |
|---|---|---|
| Component screenshots in the repo ([`docs/surfaces/point-of-sale/screenshots`](https://github.com/Shopify/ui-extensions/tree/9e33121efd29/packages/ui-extensions/docs/surfaces/point-of-sale/screenshots)) | 34 `*-default` images, 34 `*-thumbnail`, 20 target screens (one is the smart grid) | Checked. Downloaded and looked at every image on the component pages (36 files) and 17 of the screen shots. The two `s-pos-list` images (new in 2026-10) are not in the repo's screenshot folder, only on shopify.dev |
| HTML example per component (`.../components/<Name>/examples/default.html` in the same repo) | The exact markup behind each default image, so we know which props produced the picture | Checked for 10 components. Same folder pattern for the rest |
| Same images on shopify.dev (for example `.../templated-apis-screenshots/pos-ui-extensions/2025-10/button-default-DKZbKEDr.png`) | Identical pictures, hashed file names | Checked. Linked from each component's `.md` page. `s-qr-code` has none |
| Component `.d.ts` types in `@shopify/ui-extensions` 2026.10.3 | Props, tone and size keyword names, the full icon name list | Checked. Names only, no pixel values |
| POS Figma UI kit | Would have been the source | **Dead.** [The link in the docs](https://www.figma.com/community/file/1493617217926107705) returns 404 for a visitor who is not logged in. A forum reply says it is deprecated ([thread](https://community.shopify.dev/t/polaris-pos-ui-figma-lib/28750)) |
| `polaris-2.js` (Shopify's web component script) | Admin look for 28 shared tags | Not POS. Earlier ticket #29 showed it renders the admin look. I searched it for the POS colours below and found none, so it does not share a palette with these screenshots |
| `@shopify/polaris-tokens` 9.4.2 | Admin tokens | I searched for the POS colours below and found none |
| The Dev Console in the POS app | Preview of a target on a device | Not available to me. Needs a device and a dev store |
| Apple's layout guidance | Would give device point sizes | The page I fetched does not hold a device size table. Not verified |

**What Hasham would need to do for the Figma kit.** Nothing to unlock: it is not behind a login, it is gone. If Hasham wants a person to double check, open the link above while logged in to Figma. I expect the same 404. The forum thread asks developers to describe the screens they need, so a reply there is the way to ask Shopify for the kit.

### 2. How the screenshots look

All component images are a small piece of POS UI on a faint dotted canvas, light mode. They look like captures of the real iOS app: the date wheel is the native iOS picker, and the page image includes an iPhone status bar with "9:41". Shopify does not say how they were made, so that is my reading. The target screen images show an iPad in dark mode with the POS navigation rail, home grid and cart.

Palette read from pixels (hex, light mode unless noted):

| Role | Value |
|---|---|
| Text | `#050506` |
| Secondary text, field labels | `#3e414c` |
| Hint text, "(required)" | `#818798` |
| Action blue (primary button, switch on, tile icon) | `#004dff` |
| Link and secondary button text | `#003dca` |
| Secondary button fill | `#d5d7dd` |
| Field fill | `#eeeff1` |
| Border and divider | `#e0e2e6` |
| Success fill / text | `#cbf4c6` / `#356530` |
| Info fill / text | `#8fcbff` / `#0032a6` |
| Warning fill / text | `#feeecd` / `#c78705` |
| Critical fill / text | `#f7d7d4` / `#ce2717` |
| Neutral badge fill / text | `#eeeff1` / `#3e414c` |
| Accent tile fill / border / text | `#c2e3ff` / `#0066ff` / `#003dca` |
| Dark: page / surface / panel / button surface | `#050506` / `#191b1f` / `#101114` / `#202227` |

### 3. Table per component

"Source" says where the fact comes from. Pixel numbers are in 2x pixels from the default image, followed by points in brackets. "Not pictured" means no image shows it, so the previewer has to guess.

| Tag | What we know | Source | Missing |
|---|---|---|---|
| `s-button` | Full width. 96 px tall (48), 16 px gap between stacked buttons (8). Corner radius about 16 (8). Primary: fill `#004dff`, white label. Secondary: fill `#d5d7dd`, label `#003dca`. Label about 34 px, medium weight. Primary has a faint lighter border | [button image](https://shopify.dev/assets/assets/images/templated-apis-screenshots/pos-ui-extensions/2025-10/button-default-DKZbKEDr.png), [example](https://github.com/Shopify/ui-extensions/tree/9e33121efd29/packages/ui-extensions/src/surfaces/point-of-sale/components/Button) | Critical, caution, warning tones. Loading, disabled, pressed. Inline (shrink to content) width. POS `variant` allows only auto, primary, secondary ([types](https://github.com/Shopify/ui-extensions/blob/9e33121efd29/packages/ui-extensions/src/surfaces/point-of-sale/components/Button.d.ts)) |
| `s-clickable` | A white card row with soft shadow, label inset 54 px (27). Pressed: fill `#eeeff1` plus a light blue touch circle `#cbe5fc` | clickable image | Focus, disabled |
| `s-link` | Text in `#003dca`, same size as body, no underline | link image | Underline on press, inline-in-text use |
| `s-tile` | Home-screen card. In the docs image: 342 by 214 px (171 by 107), white, soft shadow, radius about 16 (8). Icon 28 px top left in `#004dff`, then heading (`#050506`, medium) and subheading (`#3e414c`) bottom left. Accent tone: fill `#c2e3ff`, 3 px border `#0066ff`, text `#003dca`. On the iPad home grid (dark) the tile is wide, 2.4 to 1, surface `#191b1f` on page `#050506`, 17 units gap in a 1280 px wide view, 2 columns per row in that shot. Disabled tiles dim icon and text | tile image, [smart-grid screen](https://github.com/Shopify/ui-extensions/blob/9e33121efd29/packages/ui-extensions/docs/surfaces/point-of-sale/screenshots/smart-grid.png) | Tile size per device (docs image vs iPad grid differ). Item count badge look on extension tiles (the grid shot shows it only on native tiles). Pressed. Light mode grid. Phone grid |
| `s-badge` | Pill, 75 px tall (37), fully rounded, text larger than body. Five tones with fills in the palette above: neutral, success, info, warning, critical. `caution` exists in types but is not pictured | badge image, types | Caution tone. Size variants. Badge next to text inside a stack |
| `s-banner` | Full width bar, 108 px tall (54), radius about 17 (8). Round icon left, message, underlined "Dismiss" under the message (not beside it). Tones fill as the palette | banner image | Heading plus body variant. Action button look. Multi-line wrap. Non-dismissible |
| `s-modal` | Centered alert-style card. Heading centered, body centered in `#3e414c`, one full width secondary button "OK" (`#d5d7dd`). The image is zoomed about 1.1x against the button image | modal image | Primary and secondary action layout. Critical tone. Card width on phone and iPad. Backdrop colour and opacity. Scrim. Animation |
| `s-spinner` | Not a ring. Three thin horizontal tracks (`#eeeff1`) each with a dark segment (`#191b1f`) at a different position, so it is a moving bar animation. 160 px wide, bars 16 to 20 px | spinner image | The animation itself (a still shows only one frame). Size variants |
| `s-choice-list`, `s-choice` | Radio rows inside a white card with shadow. Radio 32 px (16) black ring, label body size, row pitch 74 (37). Selected: filled dot | choice list image | Checkbox (multiple) look. Disabled. Error. Description text |
| `s-text-field`, `s-number-field`, `s-email-field` | 122 px tall (61), full width. Fill `#eeeff1`, 1 px border `#e0e2e6`, radius 15 (8). Small label top left in `#3e414c` with "(required)" in `#818798`, value below in `#050506`. Same look for all three | field images | Placeholder, focused, error, disabled, details text, stepper buttons on number field, accessory slot |
| `s-text-area` | Same as text field, 224 px tall (112) for the example rows | text area image | Row growth, counter |
| `s-search-field` | 96 px tall (48), white with 1 px border, radius 16 (8), magnifier left, "Search" in `#050506` | search image | Clear button, focused |
| `s-switch` | Track 80 by 48 (40 by 24). On `#004dff`, off `#e0e2e6`, white round thumb | switch image | Disabled, label layout |
| `s-date-field`, `s-time-field` | Look like text fields. Label "Date" or "Time", value "October 8, 2025" or "11:42 AM" | field images | Picker open behaviour on a real device |
| `s-date-picker` | Card about 651 by 624 (326 by 312) with shadow. Month and year left with a small blue chevron, prev and next arrows right, weekday row small caps, 7 column grid, selected day a filled blue circle, "CANCEL" and "OK" in blue capitals bottom right | date picker image | Range or disabled days. Year picker. Phone width |
| `s-date-spinner`, `s-time-picker`, `s-time-field` picker | iOS wheel pickers in a card. Three wheels (month, day, year) or (hour, minute, AM/PM), centre row highlighted `#eeeff1`, "CANCEL" and "OK" in blue capitals | spinner images | Android look. Wheel physics |
| `s-section` | White card, shadow, radius about 17. Heading in `#3e414c`, optional action at the right in `#003dca`, then a 2 px divider `#e0e2e6`, rows below. Row pitch 82 (41) | section image | Section without heading. Nested section heading size |
| `s-pos-block` | A card with a header row: small app icon (35 px) and app name in `#3e414c`, a divider, then the content (here "Customer Loyalty" in body text). Spans the screen width in the image. On the iPad screens the block sits inside a dark detail modal, content in the left column, with a dashed purple marker showing the target name (a development marker, not part of the look) | pos-block image, [customer details screen](https://github.com/Shopify/ui-extensions/blob/9e33121efd29/packages/ui-extensions/docs/surfaces/point-of-sale/screenshots/customer-details-block.png) | Secondary action button look. Real dark block (the dark shots show the placeholder, not a drawn block). How wide a block is on a phone |
| `s-page` | iPhone sheet: status bar, header row with a close X at the left, title next to it, blue "Action" at the right, app name row with icon below, divider. On iPad (cart line screen) the title is centered between close and action | page image, [cart line screen](https://github.com/Shopify/ui-extensions/blob/9e33121efd29/packages/ui-extensions/docs/surfaces/point-of-sale/screenshots/cart-lineitem-action.png) | Back button (docs say supported, nothing pictured). Subheading. Aside slot look. Header height in points |
| `s-pos-list` | Rows with a rounded square image (about 56 px in a zoomed-out shot), title, secondary line, status text, trailing switch. A banner in the header slot, a section heading above. Two images (default, load rows incrementally) | pos-list images | Row heights. Selection look. Load more indicator. The images are scaled down about half, so numbers are unreliable |
| `s-scroll-box` | Card with white surface holding rows. Looks like a plain card. No scrollbar visible | scroll box image | Scrollbar and fade |
| `s-box` | No look of its own. In the image, text sits in a card with a padding of `base` | box image | Pixel value of `base`. See "spacing" below |
| `s-stack` | Layout only. In the image, two badges with `gap="small"` | stack image | Pixel values for every gap keyword |
| `s-divider` | A 2 px line `#e0e2e6` inset from the card edge | divider image | Colour variants |
| `s-heading` | Three levels visible (H2, H3, H4), bold, much larger than body. The image is zoomed so sizes cannot be taken from it | heading image | Real point sizes and weights |
| `s-text` | `type` generic and strong visible: body in `#050506`, strong in bold. Small and colour tones not pictured | text image | Small, subdued, tones |
| `s-icon` | Line icons, 32 to 37 px (16 to 18) in `#050506`. Arrows shown. Full name list is in the types (the icon list in the shared type file) | icon image, [types](https://github.com/Shopify/ui-extensions/blob/9e33121efd29/packages/ui-extensions/src/surfaces/point-of-sale/components/components-shared.d.ts) | The glyphs themselves. Size and tone variants. No SVG source found |
| `s-image` | With no real source, a blue block (`#c2e3ff`) with a picture glyph in `#003dca`, radius 17 | image image | Loading and error look. Aspect handling |
| `s-embed` | A card with a printer glyph and grey skeleton bars `#d9dbde` | embed image | What it shows with content |
| `s-empty-state` | Centered. Info glyph (32 px), title in medium body, supporting copy in `#3e414c`, then a full width primary button (96 px tall) | empty state image | Secondary action variant. Illustration option |
| `s-tabs` (`s-tab`, `s-tab-list`, `s-tab-panel`) | Segmented control. Track `#e0e2e6`, 78 px tall (39), selected tab a white pill with bold label, other tab muted. Panel text below | tab image | Many-tab overflow. Focus |
| `s-qr-code` | No screenshot on its page | none | Everything. Draw as a plain QR with a quiet zone |

### 4. Layout on devices

- **Home grid (iPad, dark).** Left navigation rail with icons (home, orders, tags, customer, more), a search field with a barcode icon, a tile grid on the left and the cart column on the right. The shot is 4 to 3. In it the page background is `#050506`, tiles `#191b1f`, the cart panel `#101114`, the Checkout button `#202227`. ([screen](https://github.com/Shopify/ui-extensions/blob/9e33121efd29/packages/ui-extensions/docs/surfaces/point-of-sale/screenshots/smart-grid.png))
- **Detail screens as modals (iPad).** Customer, product, order, register and cart line screens open as a dark modal card inset from the screen edges, with an X at top left. The page content (and the block) sits in the left column. Native action buttons ("Add to cart", "Open session") sit in a right column, and an action menu item target is a row in that column. ([customer](https://github.com/Shopify/ui-extensions/blob/9e33121efd29/packages/ui-extensions/docs/surfaces/point-of-sale/screenshots/customer-details-block.png), [product](https://github.com/Shopify/ui-extensions/blob/9e33121efd29/packages/ui-extensions/docs/surfaces/point-of-sale/screenshots/product-details-block.png), [register](https://github.com/Shopify/ui-extensions/blob/9e33121efd29/packages/ui-extensions/docs/surfaces/point-of-sale/screenshots/register-details-block.png))
- **Post-purchase action (iPad).** A full screen, not a card: X top left, large "Change due" heading, two columns, a full width blue "Done" button at the bottom. ([screen](https://github.com/Shopify/ui-extensions/blob/9e33121efd29/packages/ui-extensions/docs/surfaces/point-of-sale/screenshots/post-purchase-action.png))
- **Phone.** Only the `s-page` image shows a phone. No screen shows the phone home grid, a phone modal or a phone block.
- **Device sizes.** Shopify's pages give none. `shopify.device.isTablet()` is the only form factor signal ([Device API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/device-api.md)). The iPad shots have a 4 to 3 screen. Point sizes of current iPads and iPhones are not in a source I could open. Unverified.
- **Dark mode.** The screens are dark. The component images are light. I found nothing that says how POS picks one, so the previewer cannot say either. Light component look plus dark screen look is what the evidence shows.
- **Spacing.** `SizeKeyword` is `small-500` to `large-500` with `small`, `base`, `large` in the middle. No pixel value is published in types or docs. The only pixel facts are the 8 px gap and 44 px target on the performance page and what I measured: 8 pt between buttons, 48 pt button height, 16 pt section inset. Any other mapping is a guess.

### 5. What may be reused

| Thing | Terms | Verdict |
|---|---|---|
| `@shopify/ui-extensions`, `@shopify/ui-extensions-tester` | MIT, package.json of both says MIT; repo has `LICENSE.md` "Copyright 2020-present, Shopify Inc." | Free to use |
| Screenshots and HTML examples inside that repo | Same repo, so MIT covers them unless a file says otherwise. I found no separate notice. The README and CONTRIBUTING say nothing about docs images | Most likely reusable. Not legal advice. They show Shopify's app UI and the POS logo area in the iPad shots, so trademark is a separate matter |
| The same images on shopify.dev | I did not find terms for them. Use the repo copy, not the shopify.dev copy | Unverified |
| `polaris-2.js` on Shopify's CDN | Loaded from the CDN by the gallery, not copied | Fine to load, as phase one does. Redistribution not checked |
| Palette and measurements in this note | Our own measurements of a public image | Ours to use |
| Figma kit | Gone | n/a |
| `@shopify/polaris` repo | GitHub reports no licence file for the repo root (NOASSERTION) | Not needed here. Do not copy from it |

### 6. Stand-ins for the POS APIs

All shapes are from the `2026-10` types in the repo, read in full for each. The tester package `@shopify/ui-extensions-tester` (MIT) already builds typed mocks of the `shopify` global and could be reused for shape and defaults instead of writing ours ([README](https://github.com/Shopify/ui-extensions/blob/9e33121efd29/packages/ui-extensions-tester/README.md)). I did not run it in a browser. Needs checking: it is meant for jsdom with vitest.

A key finding: the POS APIs hand extensions **ids, not records**. `shopify.customer` is `{ id: number }`, `shopify.order` is `{ id, name, customerId? }`, `shopify.product` is `{ id, variantId }`. Names, emails, prices and order history come from Direct API access (`fetch('shopify:admin/api/graphql.json')`, POS 10.6 or later) or from the app's own backend ([POS UI extensions](https://shopify.dev/docs/api/pos-ui-extensions/latest.md)). A useful preview therefore needs a stand-in for `fetch` that answers those two URL shapes with fixture data.

| API (global `shopify.*`) | Needed for previews | Shape |
|---|---|---|
| `cart` | Yes. Cart-line and post-purchase templates read it | `cart.current` is a signal `{ value, subscribe(fn) => unsubscribe }` holding `Cart`: `subtotal`, `taxTotal`, `grandTotal` (strings), `currency`, `note?`, `cartDiscounts[]`, `customer? { id }`, `lineItems[]`, `properties` record. A line item has `uuid`, `price?` (number), `quantity`, `title?`, `variantId?`, `productId?`, `discounts[]`, `taxable`, `taxLines[]`, `sku?`, `vendor?`, `properties`, `isGiftCard`. Methods: `addLineItem`, `setCustomer`, `applyCartDiscount(type, title, amount?)` and about 20 more, all returning promises |
| `cartLineItem` | Yes, on the cart line targets | One `LineItem` as above |
| `customer` | Yes | `{ id: number }` |
| `order`, `draftOrder` | Yes, on the order and draft order screens | `{ id, name, customerId? }` |
| `product` | Yes | `{ id, variantId }` |
| `navigation` | Yes, for the list-and-second-screen template | Browser Navigation API subset: `navigate(url, { state? })` returns a promise, `currentEntry { key, url, getState() }`, `back()`, listeners for `currententrychange` and `navigatesuccess` |
| `action` | Yes, every tile and menu item template | `presentModal()` |
| `toast` | Yes | `show(message: string)` |
| `storage` | Yes | `get`, `set`, `delete`, `clear`, `entries` all promises, plus `current` with one signal per key. `set` rejects with a `StorageError` whose code is `RecordsCount`, `RecordSize`, `KeyType` or `KeySize` |
| `scanner` | Only the scanner template | `scannerData.current` signal of `{ data?, source? }`, `sources.current` signal of `camera`, `external`, `embedded`, `showCameraScanner()`, `hideCameraScanner()`. Modal targets only |
| `locale` | Yes, cheap | `locale.current` signal of a string such as `en-US` |
| `connectivity` | Yes, cheap | `connectivity.current` signal of `{ internetConnected: 'Connected' or 'Disconnected' }` |
| `session` | Yes | `currentSession { shopId, userId, shopDomain, locationId, currency, posVersion }`, `staffMember` signal `{ id }`, `getSessionToken()`, `deviceId` |
| `device` | Yes | `name`, `registerName`, `getDeviceId()`, `isTablet()` (promise) |
| `fetch` (Direct API and own backend) | Yes | Must answer `shopify:admin/api/graphql.json` with fixtures |
| Product search, camera, cash drawer, print, pin pad | No | Out of scope for the first five templates |

### 7. Keeping the previewer from drifting

1. **Component list test.** Read every `.d.ts` in `packages/ui-extensions/src/surfaces/point-of-sale/components` of `@shopify/ui-extensions` (40 tags in 2026.10.3, per ticket #29) and fail if the previewer's registry is missing a tag or has an extra one. Run it in CI against the pinned package version.
2. **Prop test.** For each tag, compare the stand-in's accepted props and tone or variant values with the type (for example `s-button` variant is only auto, primary, secondary). Fail on any value the type allows that the stand-in cannot draw.
3. **Screenshot manifest.** Store the repo path and blob SHA of each component screenshot we measured from. A weekly or release job fetches the tree for the current branch and lists changed or new files. A changed hash means a look change: re-measure.
4. **Visual check per component.** Render the docs example (`examples/default.html`) in the stand-in and compare with the repo image at one size. A coarse diff (colour of the main fill, bounding box height within a few percent) is enough to catch large drift. Keep the tolerance loose because of the scale caveat above.
5. **Release checklist** when Shopify ships an API version (about every quarter, next candidate 2027-01): bump the pinned package, run tests 1 to 3, read the version's changelog for POS components, check the screenshot manifest, rerun the five template previews and look at them next to the new images, update the "approximate preview" stamp date, and do one device check through `shopify app dev`.
6. **Say what it is.** The frame stays labelled "Approximate preview, not the POS app".

## Not verified

- Any real device. All numbers come from images, not a running POS app.
- The 2 pixels per point assumption. It fits the 8 and 48 point numbers and Shopify's 8 and 44 pixel rule, but no source states it.
- Fonts and type sizes. Body text cap height is about 23 px, which suggests about 16 to 17 pt, but heading and small sizes are not safe to read from these images.
- Android look. No Android screenshot found anywhere in the repo or docs.
- Whether the images are real app captures or rendered some other way. I read them as captures. Shopify does not say.
- Whether the forum reply is from Shopify staff. It reads that way, and the user name matches a poster there, but I did not confirm it.
- Terms for the shopify.dev copies of the images. I could not find them.
- The Figma file from inside a logged in account. The page returned 404 without a login. A logged in view is not checked.
- Whether `@shopify/ui-extensions-tester` runs in a plain browser page.

## Open questions for Hasham

1. The Figma kit is gone, so the previewer will rest on Shopify's screenshots and my measurements. Is "approximate, built from Shopify's public screenshots" good enough for the first release? I think yes, since the real proof is a device check anyway.
2. The screenshots are MIT in Shopify's repo but show Shopify's app. Should we ship a few of them in our public repo as visual references, or only link to them and keep our own measured numbers? I would link, not copy, and keep our own table.
3. Does anyone on the team have an iPad, an iPhone and an Android tablet with the POS app and a dev store? Ten minutes with a ruler tool on each would settle the spacing scale, the type sizes, phone layout and the modal frame. That is the biggest gap.
4. Should the preview show dark mode for screens (as Shopify's screens do) and light for components, or one theme? I would default to light and add a dark toggle later, because the evidence for dark is only the iPad screens.
