# POS targets rules

Rules for picking a POS extension target, opening modals and pages, and moving between screens.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## POS-TGT-01

- Check: lint
- Surfaces: pos
- Rule: Render only the components the extension target allows. A tile target allows s-tile. A menu item target allows s-button. A block target allows 14 components: badge, box, button, date picker, date spinner, heading, icon, image, modal, POS block, section, stack, text and time picker. A modal target allows the other POS components, but not s-tile.
- Reason: Shopify's targets page lists the components each target allows. A bad component can replace the whole extension with an error screen on the device.
- Source: [POS targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets), [Home screen targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/home-screen), [Product details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/product-details), [POS web components](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components)

## POS-TGT-02

- Check: lint
- Surfaces: pos
- Rule: Render one s-tile per extension, on the pos.home.tile.render target.
- Reason: Shopify's Tile and home screen target pages say so. Read the source for the original wording.
- Source: [Tile](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/tile), [Home screen targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/home-screen)

## POS-TGT-03

- Check: lint
- Surfaces: pos
- Rule: Render one s-button per extension on a menu item target.
- Reason: Shopify's cart, customer and order details target pages say so. Read the source for the original wording.
- Source: [Cart details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/cart-details), [Customer details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/customer-details), [Order details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/order-details)

## POS-TGT-04

- Check: review
- Surfaces: pos
- Rule: Pick the target for the job. A tile shows status, a quick action or the way into a workflow. A menu item is the way into a modal. A modal holds forms, steps and whole workflows. A block shows inline content such as metrics or instructions.
- Reason: Shopify's POS UI extensions reference and Apps in POS page say so. Read the source for the original wording.
- Source: [POS UI extensions reference](https://shopify.dev/docs/api/pos-ui-extensions/latest), [Apps in POS](https://shopify.dev/docs/apps/build/pos)

## POS-TGT-05

- Check: review
- Surfaces: pos
- Rule: A tile or menu item opens its workflow with shopify.action.presentModal(). Its click handler does not do complex work.
- Reason: Shopify's Tile page and Action API page say so. Read the source for the original wording.
- Source: [Tile](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/tile), [Action API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/action-api)

## POS-TGT-06

- Check: review
- Surfaces: pos
- Rule: Call shopify.action.presentModal() from a tap by staff. Never call it at start-up or from background code.
- Reason: Shopify's Action API page say so. Read the source for the original wording.
- Source: [Action API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/action-api)

## POS-TGT-07

- Check: review
- Surfaces: pos
- Rule: Use the background target (pos.app.ready.data) only for session work that has no UI. If staff must see, confirm or act on something, use a render target. Write the start-up code so it is safe to run more than once.
- Reason: Shopify's app background target page say so. Read the source for the original wording.
- Source: [App background target](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/app-background)

## POS-TGT-08

- Check: lint
- Surfaces: pos
- Rule: Use the Navigation API and the Scanner API only in a modal action target.
- Reason: Shopify's Navigation API and Scanner API pages say so. Read the source for the original wording.
- Source: [Navigation API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/navigation-api), [Scanner API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/scanner-api)

## POS-TGT-09

- Check: measure
- Surfaces: pos
- Rule: Keep the built extension bundle at 64 KB or smaller.
- Reason: Shopify's POS UI extensions reference gives the limit, and Shopify enforces it when you deploy.
- Source: [POS UI extensions reference](https://shopify.dev/docs/api/pos-ui-extensions/latest)

## POS-TGT-10

- Check: review
- Surfaces: pos
- Rule: Do not assume the target shows. Register details extensions show only for staff with register permission, and a session token exists only for users who have the app's permission. Give every extension a fallback.
- Reason: Shopify's register details target page and Session API page say so. Read the source for the original wording.
- Source: [Register details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/register-details), [Session API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/session-api)

## POS-TGT-11

- Check: lint
- Surfaces: pos
- Rule: Put no secrets or tokens in extension code, such as an Admin API token, a payment key or a client secret. The bundle ships to every device the extension runs on.
- Reason: This is Polish's call. Shopify's POS docs say the bundle ships to devices, and a secret in it is readable by anyone who has one.
- Source: [POS UI extensions reference](https://shopify.dev/docs/api/pos-ui-extensions/latest), [Apps in POS](https://shopify.dev/docs/apps/build/pos)

## POS-TGT-12

- Check: lint
- Surfaces: pos
- Rule: Write Preact with s-* components, on API version 2026-10. Do not import from @shopify/ui-extensions-react, @shopify/ui-extensions/point-of-sale, react or react-dom. The one exception is `import { posListTemplate } from "@shopify/ui-extensions/point-of-sale"`, because only that module exports it. Do not call reactExtension or use onPress. Old API versions are out of scope.
- Reason: Shopify's upgrade guide says React-based components ended at API version 2025-07 and later versions use web components. Mixing the two styles breaks the extension.
- Source: [Upgrading to 2025-10](https://shopify.dev/docs/apps/build/pos/upgrading-to-2025-10), [POS UI extensions reference](https://shopify.dev/docs/api/pos-ui-extensions/latest)

## POS-TGT-13

- Check: review
- Surfaces: pos
- Rule: Context APIs give ids, not records. Fetch names, prices and history with the Direct API or from the app's backend.
- Reason: Shopify's customer, order and product details target pages say so. Read the source for the original wording.
- Source: [Customer details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/customer-details), [Order details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/order-details), [Product details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/product-details)

## POS-TGT-14

- Check: review
- Surfaces: pos
- Rule: Leave out the menu item target when the default menu item that POS supplies is enough to open the modal.
- Reason: Shopify's pos-action extension template says POS supplies a default menu item when the menu item target is omitted.
- Source: [pos-action extension template](https://github.com/Shopify/extensions-templates/blob/main/pos-action/shopify.extension.toml.liquid)

## POS-TIL-01

- Check: review
- Surfaces: pos
- Rule: Give the tile a heading that says the action and is specific: "Apply loyalty discount", not "Loyalty app".
- Reason: Shopify's Tile page and home screen target page say so. Read the source for the original wording.
- Source: [Tile](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/tile), [Home screen targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/home-screen)

## POS-TIL-02

- Check: review
- Surfaces: pos
- Rule: Use the tile subheading for live context: the cart total, whether the action is allowed, or the current status.
- Reason: Shopify's Tile page and home screen target page say so. Read the source for the original wording.
- Source: [Tile](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/tile), [Home screen targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/home-screen)

## POS-TIL-03

- Check: review
- Surfaces: pos
- Rule: Use itemCount for things staff can act on, such as pending items or alerts, not for plain information. Keep it a small whole number, because POS may clamp or shorten big ones.
- Reason: Shopify's Tile page say so. Read the source for the original wording.
- Source: [Tile](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/tile)

## POS-TIL-04

- Check: review
- Surfaces: pos
- Rule: Update the tile as soon as the data changes: its enabled state, badge and subheading. Staff should see the system respond.
- Reason: Shopify's home screen target page say so. Read the source for the original wording.
- Source: [Home screen targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/home-screen)

## POS-TIL-05

- Check: review
- Surfaces: pos
- Rule: When the function is not available, show a disabled tile and say why in the subheading, or explain in the modal. Do not hide the tile without a word.
- Reason: Shopify's home screen target page say so. Read the source for the original wording.
- Source: [Home screen targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/home-screen)

## POS-TIL-06

- Check: lint
- Surfaces: pos
- Rule: A tile takes taps and a long press only. Do not build swipe, drag or other gestures on it.
- Reason: Shopify's Tile page say so. Read the source for the original wording.
- Source: [Tile](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/tile)

## POS-NAV-01

- Check: review
- Surfaces: pos
- Rule: Move between screens by URL, so every screen has an address, and pass context to the next screen in navigation state.
- Reason: Shopify's Navigation API page say so. Read the source for the original wording.
- Source: [Navigation API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/navigation-api)

## POS-NAV-02

- Check: review
- Surfaces: pos
- Rule: Keep navigation state to data that can be serialised. Do not put functions, class instances or circular references in it.
- Reason: Shopify's Navigation API page say so. Read the source for the original wording.
- Source: [Navigation API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/navigation-api)

## POS-NAV-03

- Check: review
- Surfaces: pos
- Rule: Every pushed screen stays in memory. For a small change of view, swap components on the same screen instead of adding another.
- Reason: Shopify's POS performance page say so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-NAV-04

- Check: review
- Surfaces: pos
- Rule: Give a sub-screen a way back to its parent. Shopify says s-page supports navigation titles and back button support. How the back button is controlled is not documented, so check it on a device.
- Reason: Shopify's POS web components page and Page page say so. Read the source for the original wording.
- Source: [POS web components](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components), [Page](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/page)

## POS-NAV-05

- Check: review
- Surfaces: pos
- Rule: Give tabs short, predictable labels. The controls value of each tab matches the id of its panel.
- Reason: Shopify's Tabs page say so. Read the source for the original wording.
- Source: [Tabs](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/tabs)

## POS-NAV-06

- Check: review
- Surfaces: pos
- Rule: Each screen runs in its own sandbox, so module variables are not shared when staff navigate. Pass data in navigation state or in Storage.
- Reason: Shopify's Navigation API page say so. Read the source for the original wording.
- Source: [Navigation API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/navigation-api)

## POS-MOD-01

- Check: review
- Surfaces: pos
- Rule: Use s-modal for a confirmation, critical information or a short task that needs focus. It blocks the screen behind it.
- Reason: Shopify's Modal page say so. Read the source for the original wording.
- Source: [Modal](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/modal)

## POS-MOD-02

- Check: lint
- Surfaces: pos
- Rule: Give every s-modal a short heading that says its purpose or action.
- Reason: Shopify's Modal page say so. Read the source for the original wording.
- Source: [Modal](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/modal)

## POS-MOD-03

- Check: review
- Surfaces: pos
- Rule: For a destructive confirmation, set tone="critical" on the primary action button. Leave the tone alone otherwise.
- Reason: Shopify's Modal page say so. Read the source for the original wording.
- Source: [Modal](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/modal)

## POS-MOD-04

- Check: review
- Surfaces: pos
- Rule: Give staff a way out: a Cancel or Go back button in the secondary actions of the modal.
- Reason: Shopify's Modal page say so. Read the source for the original wording.
- Source: [Modal](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/modal)

## POS-MOD-05

- Check: review
- Surfaces: pos
- Rule: Keep modal content to what is essential. Split a long workflow into steps.
- Reason: Shopify's Modal page say so. Read the source for the original wording.
- Source: [Modal](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/modal)

## POS-MOD-06

- Check: review
- Surfaces: pos
- Rule: Never show two modals at the same time.
- Reason: Shopify's Modal page say so. Read the source for the original wording.
- Source: [Modal](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/modal)

## POS-MOD-07

- Check: review
- Surfaces: pos
- Rule: A modal with no primary action shows an info tone and an OK button. Add your own primary action when the modal needs a decision.
- Reason: Shopify's Modal page say so. Read the source for the original wording.
- Source: [Modal](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/modal)

## POS-MOD-08

- Check: review
- Surfaces: pos
- Rule: Build a full-screen workflow with s-page inside a modal action target. Do not use s-page for inline or block content.
- Reason: Shopify's Page page say so. Read the source for the original wording.
- Source: [Page](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/page)

## POS-MOD-09

- Check: review
- Surfaces: pos
- Rule: Use the page heading and subheading to say the purpose of the workflow and the step staff are on.
- Reason: Shopify's Page page say so. Read the source for the original wording.
- Source: [Page](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/page)

## POS-MOD-10

- Check: lint
- Surfaces: pos
- Rule: Put one element in the secondary actions slot of s-page: the page's most important action. Everything else goes in the page body.
- Reason: Shopify's Page page say so. Read the source for the original wording.
- Source: [Page](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/page)

## POS-MOD-11

- Check: review
- Surfaces: pos
- Rule: Use the aside slot of s-page for navigation, help or supporting information.
- Reason: Shopify's Page page say so. Read the source for the original wording.
- Source: [Page](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/page)

## POS-MOD-12

- Check: review
- Surfaces: pos
- Rule: Handle staff dismissing the modal. Save progress where you can, and say clearly when an operation was left unfinished.
- Reason: Shopify's Action API page say so. Read the source for the original wording.
- Source: [Action API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/action-api)

## POS-MOD-13

- Check: review
- Surfaces: pos
- Rule: Use a modal workflow only when the task needs more room, several steps or complex input. A simple action stays on a button.
- Reason: Shopify's Action API page say so. Read the source for the original wording.
- Source: [Action API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/action-api)

## POS-MOD-14

- Check: review
- Surfaces: pos
- Rule: Make the label of the tile or menu item say what the modal holds or does.
- Reason: Shopify's Action API page say so. Read the source for the original wording.
- Source: [Action API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/action-api)

## POS-MOD-15

- Check: review
- Surfaces: pos
- Rule: Put a big form in a full-screen modal page, not in a small s-modal.
- Reason: Shopify's home screen target, Modal and Page pages say so. Read the source for the original wording.
- Source: [Home screen targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/home-screen), [Modal](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/feedback-and-status-indicators/modal), [Page](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/page)

## POS-MOD-16

- Check: lint
- Surfaces: pos
- Rule: On a modal target, start with s-page.
- Reason: Shopify's POS discount tutorial and Page page show every modal starting with s-page. Read the source for the original wording.
- Source: [Build a POS discount extension](https://shopify.dev/docs/apps/build/pos/tutorials/build-discount-extension), [Page](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/page)

## POS-MOD-17

- Check: review
- Surfaces: pos
- Rule: Put the content of a modal page in s-scroll-box, so it works on every device size.
- Reason: Shopify's POS discount tutorial says most components belong in a scroll box so the UI works on different device sizes.
- Source: [Build a POS discount extension](https://shopify.dev/docs/apps/build/pos/tutorials/build-discount-extension), [Scroll box](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/scroll-box)
