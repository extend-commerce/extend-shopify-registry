# What checkout and customer account pages look like

Research for Polish phase three, so a browser preview can imitate the pages. Checked 2026-12-15. Sources opened in this session: Shopify's docs, the screenshot files on branch `2026-10` of [Shopify/ui-extensions](https://github.com/Shopify/ui-extensions), and the Polaris web components page. No image from those repos is copied here. Pixel numbers are measurements of those PNG files. I did not find a public checkout stylesheet to read, so there are no values taken from checkout CSS. I did not log in, place an order, or submit a form.

Each value is marked **measured** (from a PNG in this session), **published** (Shopify states it), **derived** (arithmetic on a measured or published number), or **guessed**. Anything else is **unverified**.

## Answer

Checkout and customer account extensions do not ship their own CSS. "Component styling is controlled by the merchant's branding settings and can't be overridden with custom CSS." [Using Polaris web components](https://shopify.dev/docs/api/polaris/using-polaris-web-components). The preview can imitate the default look in Shopify's screenshots. It cannot claim to be a merchant's checkout.

The only pixel table Shopify publishes for the spacing keywords is for App Home, at a 16px root font. Checkout and customer account use the same keyword names. They do not publish a second table. Whether they render those same pixels is unverified.

The page diagrams in the repo are single-column. I did not find a screenshot in the set I opened that shows the desktop checkout as a main column beside an order summary. Those widths are unverified.

## Spacing keywords

Published for App Home, assuming a root font size of 16px. `small` is an alias of `small-100`. `large` is an alias of `large-100`. [Using Polaris web components, Spacing sizes](https://shopify.dev/docs/api/polaris/using-polaris-web-components#scale).

| Keyword | Published size |
| --- | --- |
| `none` | `0` |
| `small-500` | `0.125rem` (2px) |
| `small-400` | `0.25rem` (4px) |
| `small-300` | `0.375rem` (6px) |
| `small-200` | `0.5rem` (8px) |
| `small-100`, `small` | `0.75rem` (12px) |
| `base` | `1rem` (16px) |
| `large-100`, `large` | `1.25rem` (20px) |
| `large-200` | `1.5rem` (24px) |
| `large-300` | `2rem` (32px) |
| `large-400` | `2.5rem` (40px) |
| `large-500` | `3rem` (48px) |

The page says this is App Home, and that the sizes match the current and the updated admin. It does not say checkout uses the table. Checkout branding can change the look. [About checkout styling](https://shopify.dev/docs/apps/build/checkout/styling). Using this table for a checkout preview is a guess until someone measures a checkout.

Corner radius keywords on `s-box` and `s-stack` are `none`, `small-100`, `small`, `base`, `large`, `large-100`, and `max`. No pixel value is published. [Stack](https://shopify.dev/docs/api/checkout-ui-extensions/latest/web-components/layout-and-structure/stack).

The old checkout spacing names map to the new ones as: `extraTight` to `small-400`, `tight` to `small-200`, `base` to `base`, `loose` to `large-200`, `extraLoose` to `large-500`. [Migrate BlockSpacer](https://shopify.dev/docs/apps/build/checkout/migrate-to-web-components/block-spacer). That page does not give pixels either. The 2025-07 spacing type names `none`, `extraTight`, `tight`, `base`, `loose`, `extraLoose` and also gives no pixels, except that `none` is 0px. [BlockStack, 2025-07](https://shopify.dev/docs/api/checkout-ui-extensions/2025-07/ui-components/layout-and-structure/blockstack).

## What the component screenshots measure

Files are on branch `2026-10`. Image pixels, not confirmed CSS pixels. I did not find a statement that these PNGs are 2x. Dividing by 2 would be a guess. Do not do that until a stylesheet or a device check says so.

| What | Image pixels | Colour | Source |
| --- | --- | --- | --- |
| Primary button | Height 102 (y 248–349). Blue body about x 574–773, so about 200 wide. Top row is inset about 15px from those side edges | Fill `#005bd3`, rgb(0, 91, 211). Label is white, punched out of the fill | [button-default.png](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions/docs/surfaces/checkout/screenshots/button-default.png). Measured |
| Secondary button | Same row as the primary. Label "Cancel" is the same blue. Fill is near white | Fill about `#fafbfb`, rgb(250, 251, 251). Label `#005bd3` | Same file. Measured. Border colour was not a clean run of one hex. Unverified |
| Banner | Content box about x 262–858 (597 wide) and y 252–348 (97 tall). Top edge is about 22px narrower than the middle, so the corner inset is about 11px | Fill `#f5f5f5`. Edge sample `#e3e3e3`. Text `#1c1c1c` | [banner-default.png](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions/docs/surfaces/checkout/screenshots/banner-default.png). Measured. This is the info/auto banner in the docs example "Free shipping on all orders." Success, warning, and critical fills are not in this file. Unverified |
| Text field | About y 248–351 (104 tall) and about 580 wide | Fill white `#ffffff`. Border row `#dedede`, rgb(222, 222, 222). Value text `#000000` | [text-field-default.png](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions/docs/surfaces/checkout/screenshots/text-field-default.png). Measured |
| Checkout modal | White panel on the order of 560 by 513, inside a 1120×598 image | Scrim sample `#646464`, rgb(100, 100, 100) | [modal-default.png](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions/docs/surfaces/checkout/screenshots/modal-default.png). Measured, coarse: the white detector also counted interior content |
| Customer account action modal | White card x 122–1017 and y 64–538, so 896 by 475, on a 1140×599 image. Save button 293 by 81 | Card white. Save fill `#005bd3`. Scrim in the opaque area about `#606060` from the colour count. The corner pixel is transparent, not black | [customeraccountaction-default.png](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions/docs/surfaces/customer-account/screenshots/customeraccountaction-default.png). Measured |
| Page header card | 784 by 352 on a 1140×598 image | Card edge sample `#f5f5f5`. Page behind it `#fafbfb` | [page-default.png](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions/docs/surfaces/customer-account/screenshots/page-default.png). Measured |

Docs pages that show the same components, without a separate image URL extracted in this session:

- [Banner](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/feedback-and-status-indicators/banner)
- [Button](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/button)

I did not open the text field or modal docs pages, so I am not citing a docs URL for those two. The PNGs above are the files that were measured. I did not compare them byte for byte with the images on shopify.dev. Unverified that the CDN copies match.

Button tones published, not measured: `auto`, `neutral`, `critical`. Variants: `auto`, `primary`, `secondary`. [Button](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/actions/button). Banner tones published, not measured except the default image: `auto`, `info`, `success`, `warning`, `critical`. [Banner](https://shopify.dev/docs/api/checkout-ui-extensions/2026-10/web-components/feedback-and-status-indicators/banner).

## Page chrome in the diagrams

These are annotated target maps, not a CSS dump. Pink and blue dashed rectangles are the extension slots, not the checkout.

Checkout location images use a pale page, `#f6f5ff`, rgb(246, 245, 255). [supported-locations-information.png](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions/docs/surfaces/checkout/screenshots/supported-locations-information.png), 990×4784. The white sheet starts near y 104 and runs x 178–811, so 634 wide, measured. The diagram is one column: "Show order summary" and a total, then the step trail. The one-page file is the same idea, with the summary expanded in place. [supported-locations-one-page-checkout.png](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions/docs/surfaces/checkout/screenshots/supported-locations-one-page-checkout.png), 990×9334. The order-summary file is 1485×3279 and the top of it is still one rounded card, not a two-column page. [supported-locations-order-summary.png](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions/docs/surfaces/checkout/screenshots/supported-locations-order-summary.png).

So, from these files: the small checkout is a single column, the order summary collapses to a row, and the card in the 990-wide information image is 634 image pixels wide. Main-column width and order-summary width on a desktop checkout are unverified. I did not reach a live checkout.

The deprecated `checkout.liquid` page publishes breakpoints at 0, 750, 1000, and 1300. It also says that layout is unsupported for the information, shipping, and payment steps. [CSS styling in checkout.liquid](https://shopify.dev/docs/storefronts/themes/architecture/layouts/checkout-liquid/checkout-css). Those numbers are published for the old checkout. They are not confirmed for current checkout. Unverified for the preview.

Customer account order status, [target-overview-order-status-extension.png](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions/docs/surfaces/customer-account/screenshots/target-overview-order-status-extension.png), 1248×4260. Corner wash `#c8e5fe`, rgb(200, 229, 254). At y 500 the white sheet runs about x 206–1067 (862 wide) and a right rail of product thumbnails sits after that. Measured on this one image. It is a docs diagram of a store called "Plain Goods", with target overlays, not a statement of the layout CSS. Header: shop name, Shop, Orders. Then the block slot, then "Order #1411".

The full-page diagrams are 1248×929 and mostly the pale overlay. [target-overview-full-page-extension.png](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions/docs/surfaces/customer-account/screenshots/target-overview-full-page-extension.png) and [target-overview-full-page-order-specific-extension.png](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions/docs/surfaces/customer-account/screenshots/target-overview-full-page-order-specific-extension.png). I did not treat them as typography samples.

## Type, colour, and chrome that are not in a stylesheet

| Need | What I have | Mark |
| --- | --- | --- |
| Font family | Merchants pick a heading font and a body font. No default family name on the pages opened | Unverified. [Checkout style](https://help.shopify.com/en/manual/checkout-settings/customize-checkout-configurations/checkout-style) |
| Text size, weight, line height | Not in the component docs as pixels. Not measured from the PNGs, because a screenshot is not a font metric | Unverified |
| Default accent | The primary button in the component PNG is `#005bd3` | Measured, that file only. A merchant's branding replaces it. [About checkout styling](https://shopify.dev/docs/apps/build/checkout/styling) |
| Page background | `#f6f5ff` on the checkout diagrams. `#c8e5fe` at the corner of the order status diagram | Measured, those files |
| Body text | `#1c1c1c` on the banner, `#000000` on the field value | Measured, those files |
| Field | White fill, `#dedede` border, about 104 image pixels tall | Measured |
| Banner tones other than the default image | Names only | Published names, colours unverified |
| Desktop column widths | Not in the screenshots I opened | Unverified |
| Mobile breakpoint for current checkout | Old page says 750. Current pages do not | Unverified for current checkout |
| Checkout CSS file | `checkout.liquid` mentions `checkout_stylesheets` and does not give a URL. No checkout-web CSS URL responded in this session | Unverified |

## Screenshots that exist

Checkout, 135 files in [the checkout screenshots folder](https://github.com/Shopify/ui-extensions/tree/2026-10/packages/ui-extensions/docs/surfaces/checkout/screenshots). Each component has `name-default.png` and `name-thumbnail.png` unless noted. Components with a default image: abbreviation, announcement, badge, banner, box, button, chat, checkbox, chip, choice list, clickable, clickable chip, clipboard, consent checkbox, consent phone field, date field, date picker, details, divider, drop zone, email field, form, grid, heading, icon, image, link, list item, map, modal, money field, number field, ordered list, paragraph, password field, payment icon, phone field, popover, press button, product thumbnail, progress, qr code, scroll box, section, select, sheet, skeleton paragraph, spinner (also a gif), stack, switch, text, text area, text field, time, tooltip, unordered list, url field. `query-container` has a thumbnail only. Extra choice-list files: `choicelist-block-variant.png`, `choicelist-grid-variant.png`, `choicelist-inline-variant.png`, `choicelist-list-variant.png`.

Page diagrams in that same folder: `block-extension-targets.png`, `static-extension-targets.png`, `placeholder-checkout.png`, and `supported-locations-` plus `chat`, `chat-thank-you`, `information`, `local-pickup`, `one-page-checkout`, `order-summary`, `order-summary-thank-you`, `payment`, `pickup-points`, `shipping`, `shop-pay`, `split-shipping`, `thank-you`.

Customer account, 39 files in [the customer account screenshots folder](https://github.com/Shopify/ui-extensions/tree/2026-10/packages/ui-extensions/docs/surfaces/customer-account/screenshots). Component images: avatar, button group, customer account action, drop zone (minimum size, mobile, preview, thumbnail), image group, menu, page, section. Page diagrams: `extension-targets.png`, `target-overview-addresses-extension.png`, `target-overview-block-extension-targets.png`, `target-overview-company-details-extension.png`, `target-overview-company-location-details-extension.png`, `target-overview-customer-details-extension.png`, `target-overview-customer-details-extension-b2b.png`, `target-overview-footer-extension.png`, `target-overview-full-page-extension.png`, `target-overview-full-page-order-specific-extension.png`, `target-overview-order-action-menu-extension.png`, `target-overview-order-action-render-extension.png`, `target-overview-order-details-extension.png`, `target-overview-order-index-orders.png`, `target-overview-order-status-extension.png`, `target-overview-order-status-order-action-menu-extension.png`, `target-overview-order-summary.png`, `target-overview-payment-methods-extension.png`, `target-overview-payment-status.png`, `target-overview-static-extension-targets.png`, and `ui-components.gif`.

A file URL is the folder URL plus the file name, on branch `2026-10`.

## Not verified

- Any live checkout or customer account page. No CSS file from checkout-web was fetched.
- Font family, size, weight, and line height.
- Banner colours for success, warning, and critical.
- Desktop main column and order summary widths, and the current mobile breakpoint.
- That the shopify.dev CDN images match these repo files.
- That App Home's spacing table is what checkout renders.
- The 2x assumption. It is not used above.
