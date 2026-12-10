# Layout rules

Rules for page structure, navigation, spacing, the app home page, and actions and buttons.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## LAY-01

- Check: review
- Rule: Build the page with the `s-page` component (or the title bar) so the title, breadcrumbs and page actions sit where the admin puts them.
- Reason: Shopify's app structure guidelines say so. Read the source for the original wording.
- Source: [App structure guidelines](https://shopify.dev/docs/apps/design/app-structure), [Page component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page)

## LAY-02

- Check: review
- Rule: Do not rebuild admin chrome (sidebar, top bar, search) inside the app body.
- Reason: Shopify's app structure guidelines say so. Read the source for the original wording.
- Source: [App structure guidelines](https://shopify.dev/docs/apps/design/app-structure)

## LAY-03

- Check: review
- Rule: Use the app nav for the app's pages. Do not add horizontal navigation beside it.
- Reason: Shopify's app structure guidelines say so. Read the source for the original wording.
- Source: [App structure guidelines](https://shopify.dev/docs/apps/design/app-structure), [Content guidelines](https://shopify.dev/docs/apps/design/content)

## LAY-04

- Check: review
- Rule: Give every page a title that describes that page. Do not repeat the title as a heading under the title bar.
- Reason: Shopify's page component documentation says so. Read the source for the original wording.
- Source: [Page component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page), [Content guidelines](https://shopify.dev/docs/apps/design/content)

## LAY-05

- Check: review
- Rule: Add a breadcrumb when the page is part of a flow. Use exactly one breadcrumb link, because the admin title bar shows one.
- Reason: Shopify's page component documentation says so. Read the source for the original wording.
- Source: [Page component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page)

## LAY-06

- Check: review
- Rule: Every sub-page has a back button to its parent page.
- Reason: Built for Shopify requirement 4.1.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## LAY-07

- Check: review
- Rule: Use the single-column layout (default page width `base`) for most pages, including the app home page.
- Reason: Shopify's layout guidelines say so. Read the source for the original wording.
- Source: [Layout guidelines](https://shopify.dev/docs/apps/design/layout)

## LAY-08

- Check: review
- Rule: Set page width `large` for dashboards (two or three equal grid columns) and for index pages with many columns.
- Reason: Shopify's layout guidelines say so. Read the source for the original wording.
- Source: [Layout guidelines](https://shopify.dev/docs/apps/design/layout)

## LAY-09

- Check: review
- Rule: Use a two-column layout for visual editors so the merchant sees the preview while editing. Use the settings template for settings pages.
- Reason: Shopify's layout guidelines say so. Read the source for the original wording.
- Source: [Layout guidelines](https://shopify.dev/docs/apps/design/layout), [Settings template](https://shopify.dev/docs/api/app-home/latest/patterns/templates/settings)

## LAY-10

- Check: review
- Rule: On detail pages, put the content that defines the resource in the primary column and status, metadata and summaries in the secondary column.
- Reason: Shopify's details template say so. Read the source for the original wording.
- Source: [Details template](https://shopify.dev/docs/api/app-home/latest/patterns/templates/details)

## LAY-11

- Check: review
- Rule: The `aside` slot only renders at page width `base`. Do not put essential content there on other widths.
- Reason: Shopify's page component documentation says so. Read the source for the original wording.
- Source: [Page component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page)

## LAY-12

- Check: review
- Rule: Lay out spacing on the 4px grid, using `s-stack` and `s-page` spacing, not hand-made margins.
- Reason: Shopify's layout guidelines say so. Read the source for the original wording.
- Source: [Layout guidelines](https://shopify.dev/docs/apps/design/layout)

## LAY-13

- Check: review
- Rule: Keep one information density on a page. Looser spacing for low density, tighter for high density, and no switching midway.
- Reason: Shopify's layout guidelines say so. Read the source for the original wording.
- Source: [Layout guidelines](https://shopify.dev/docs/apps/design/layout)

## LAY-14

- Check: review
- Rule: Put most content in cards or other containers that look like admin cards. Do not leave paragraphs of text on the bare page background.
- Reason: Built for Shopify requirement 4.1.1. Apps are rejected for breaking it.
- Source: [Layout guidelines](https://shopify.dev/docs/apps/design/layout), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## LAY-15

- Check: lint
- Rule: Give a section its title with the section `heading` property, not a separate heading placed above it.
- Reason: Shopify's layout guidelines say so. Read the source for the original wording.
- Source: [Layout guidelines](https://shopify.dev/docs/apps/design/layout), [Section component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section)

## LAY-16

- Check: review
- Rule: Put anything that describes or acts on a whole section (status, actions, count) in the section header, not its body.
- Reason: Shopify's homepage template say so. Read the source for the original wording.
- Source: [Homepage template](https://shopify.dev/docs/api/app-home/latest/patterns/templates/homepage), [Details template](https://shopify.dev/docs/api/app-home/latest/patterns/templates/details), [Section component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section)

## LAY-17

- Check: review
- Rule: Nest sections at most 2 to 3 levels deep, and only where the hierarchy helps.
- Reason: Shopify's section component documentation says so. Read the source for the original wording.
- Source: [Section component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section)

## LAY-18

- Check: review
- Rule: Put lists such as steps or news inside the section with dividers between rows, not a box around each row. Use bordered tiles only for stand-alone grid items.
- Reason: Shopify's homepage template say so. Read the source for the original wording.
- Source: [Homepage template](https://shopify.dev/docs/api/app-home/latest/patterns/templates/homepage)

## LAY-19

- Check: review
- Rule: Do not show the same content twice on a page, or offer two ways to do the same task side by side.
- Reason: Shopify's content guidelines say so. Read the source for the original wording.
- Source: [Content guidelines](https://shopify.dev/docs/apps/design/content)

## LAY-20

- Check: review
- Rule: Layout works on mobile. No whole-page horizontal scroll, no hidden content, and two columns stack into one.
- Reason: Built for Shopify requirement 4.1.1, 4.1.2. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [Layout guidelines](https://shopify.dev/docs/apps/design/layout)

## LAY-21

- Check: review
- Rule: Spacing and body text size are close to the admin's. No dark page backgrounds, and no serif or script font for most content.
- Reason: Built for Shopify requirement 4.1.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## LAY-22

- Check: review
- Rule: Switching tabs in a tab group never changes content above the tabs.
- Reason: Built for Shopify requirement 4.1.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## LAY-23

- Check: review
- Rule: The UI does not flicker, repeatedly load in and out, or shift content around.
- Reason: Built for Shopify requirement 4.1.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## LAY-24

- Check: review
- Rule: Use `s-app-nav` for the app's navigation. Highlight the parent nav item on sub-pages, and use no emoji in nav labels.
- Reason: Built for Shopify requirement 4.1.4. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## LAY-25

- Check: review
- Rule: Do not add a nav item that only points at the home page. The app name already does, through the App URL setting.
- Reason: Built for Shopify requirement 4.1.4. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## LAY-26

- Check: review
- Rule: Keep the app name short enough that it does not truncate in the pinned admin nav.
- Reason: Built for Shopify requirement 4.1.3. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## LAY-27

- Check: review
- Rule: Open full screen or the app window only from a button in the app body, never from the app nav.
- Reason: App Store requirement. Apps are rejected for breaking it.
- Source: [App structure guidelines](https://shopify.dev/docs/apps/design/app-structure)

## LAY-28

- Check: review
- Rule: Use the app window only for focused tasks (complex editors, image editing, previews). Show primary navigation in its top bar, and do not duplicate primary actions.
- Reason: Shopify's app structure guidelines say so. Read the source for the original wording.
- Source: [App structure guidelines](https://shopify.dev/docs/apps/design/app-structure)

## LAY-29

- Check: review
- Rule: When leaving the app window with unsaved changes, prompt to save. Do not add other interrupting confirmations.
- Reason: Shopify's app structure guidelines say so. Read the source for the original wording.
- Source: [App structure guidelines](https://shopify.dev/docs/apps/design/app-structure)

## LAY-30

- Check: review
- Rule: In `s-modal`, use the `heading` attribute for the title and the action slots for buttons. Do not use the deprecated fullscreen bar. Use `s-app-window` instead.
- Reason: Built for Shopify requirement 4.1.6. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## LAY-31

- Check: review
- Rule: Do not put large forms in a fixed-size modal. Make a new page instead.
- Reason: Shopify's forms guidelines say so. Read the source for the original wording.
- Source: [Forms guidelines](https://shopify.dev/docs/apps/design/user-experience/forms)

## HOM-01

- Check: review
- Rule: The home page gives status updates, lets merchants act on immediate needs, and has clear CTAs.
- Reason: Shopify's app home page guidelines say so. Read the source for the original wording.
- Source: [App home page guidelines](https://shopify.dev/docs/apps/design/user-experience/app-home-page)

## HOM-02

- Check: review
- Rule: The home page clearly says whether the app is set up and working, and how well it performs where possible.
- Reason: Built for Shopify requirement 4.2.3. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [App home page guidelines](https://shopify.dev/docs/apps/design/user-experience/app-home-page)

## HOM-03

- Check: review
- Rule: Show key metrics on the home page. If reports live on an external site, include a simplified version in the admin.
- Reason: Built for Shopify requirement 3.1.4. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [Integration guidelines](https://shopify.dev/docs/apps/build/integrating-with-shopify)

## HOM-04

- Check: review
- Rule: If the app uses a theme app block or embed, show its activation status on the home page (use `app.extensions()`).
- Reason: Built for Shopify requirement 4.2.3. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## HOM-05

- Check: review
- Rule: After dismissing everything dismissible, the home page still has live content, not just links or a welcome message.
- Reason: Built for Shopify requirement 4.2.3. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## HOM-06

- Check: review
- Rule: Do not open the home page with a text-heavy welcome card of multiple paragraphs.
- Reason: Built for Shopify requirement 4.3.4. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## HOM-07

- Check: review
- Rule: Build each home card as a section with `heading`, and `subheading` for supporting text. Setup progress goes in `supplemental`.
- Reason: Shopify's homepage template say so. Read the source for the original wording.
- Source: [Homepage template](https://shopify.dev/docs/api/app-home/latest/patterns/templates/homepage)

## HOM-08

- Check: review
- Rule: Connection settings for third-party services live inside the admin, with connect and disconnect available at any time.
- Reason: Built for Shopify requirement 3.1.5. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [Integration guidelines](https://shopify.dev/docs/apps/build/integrating-with-shopify)

## HOM-09

- Check: review
- Rule: Merchants finish primary workflows inside the admin, without going to an outside site.
- Reason: Built for Shopify requirement 3.1.2. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [Integration guidelines](https://shopify.dev/docs/apps/build/integrating-with-shopify)

## ACT-01

- Check: review
- Rule: Use at most one primary action and three secondary actions per page, and only if they apply to the whole page.
- Reason: Shopify's page component documentation says so. Read the source for the original wording.
- Source: [Page component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page)

## ACT-02

- Check: review
- Rule: Do not put actions at the bottom of a page.
- Reason: Shopify's page component documentation says so. Read the source for the original wording.
- Source: [Page component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page)

## ACT-03

- Check: review
- Rule: A card or section has at most one primary-styled action.
- Reason: Shopify's layout guidelines say so. Read the source for the original wording.
- Source: [Layout guidelines](https://shopify.dev/docs/apps/design/layout), [Section component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section)

## ACT-04

- Check: review
- Rule: A section header shows two actions inline at most. Extra ones roll into a More actions menu.
- Reason: Shopify's section component documentation says so. Read the source for the original wording.
- Source: [Section component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section)

## ACT-05

- Check: review
- Rule: In a group of related actions, the most logical next action is the visually dominant one, and the others look different.
- Reason: Built for Shopify requirement 4.2.5. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## ACT-06

- Check: review
- Rule: Use primary buttons sparingly. Use secondary for support and tertiary for supplementary actions.
- Reason: Shopify's button component documentation says so. Read the source for the original wording.
- Source: [Button component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/actions/button)

## ACT-07

- Check: review
- Rule: Place buttons in the same spots across pages.
- Reason: Shopify's button component documentation says so. Read the source for the original wording.
- Source: [Button component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/actions/button)

## ACT-08

- Check: review
- Rule: Use the critical tone only for destructive actions that are hard to undo. Pair a destructive action with a cancel button and confirm it in a modal.
- Reason: Shopify's button component documentation says so. Read the source for the original wording.
- Source: [Button component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/actions/button), [Index table composition](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table)

## ACT-10

- Check: review
- Rule: Each icon-only button has an `accessibilityLabel`.
- Reason: Shopify's button component documentation says so. Read the source for the original wording.
- Source: [Button component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/actions/button), [Section component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section)

## ACT-11

- Check: review
- Rule: For async actions, use `loading` on the button, not `disabled`. If a button is disabled, show text saying why.
- Reason: Shopify's button component documentation says so. Read the source for the original wording.
- Source: [Button component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/actions/button)

## ACT-12

- Check: review
- Rule: Do not mix the primary action with unrelated actions such as marketing or support requests.
- Reason: Shopify's alerts guidelines say so. Read the source for the original wording.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## ACT-13

- Check: review
- Rule: Row actions go in the last table cell as tertiary or icon-only buttons, or one button that opens a menu. No primary buttons in tables.
- Reason: Shopify's layout guidelines say so. Read the source for the original wording.
- Source: [Layout guidelines](https://shopify.dev/docs/apps/design/layout)

## ACT-15

- Check: review
- Rule: Support CTAs sit in a consistent, discoverable but unobtrusive place (an app nav item, a footer link, or a floating button).
- Reason: Shopify's app home page guidelines say so. Read the source for the original wording.
- Source: [App home page guidelines](https://shopify.dev/docs/apps/design/user-experience/app-home-page)
