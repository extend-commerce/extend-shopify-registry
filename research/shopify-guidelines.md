# Shopify design and content guidelines: rule candidates for admin app pages

Research for ticket #6 of the Polish phase one map. Read on 2026-12-10 from the live pages on shopify.dev. This file is a list of **candidates**. Nothing here is approved as a Polish rule yet.

Scope: admin app pages (App Home). Extension surfaces (checkout, customer account, POS) are out of scope. Rules are paraphrased. Where a rule is a Built for Shopify (BFS) rejection reason, its requirement number is shown, for example `BFS 4.2.4`.

## How to read a rule

Each line is: `ID`, check type, the rule, the BFS number if any, then the source page link(s). The first link is the page that owns the rule.

- Check `lint`: a script or regex could catch it from the text or markup.
- Check `review`: needs an agent or human to look at the page. A Polish self-check list can still ask it as a yes/no question.
- Check `measure`: has a number to test (contrast, size, Web Vitals).
- `APP STORE` means the source page says it is an App Store requirement. `BFS x.y.z` means it is a listed BFS reason for rejection.
- No rule is marked `[unverified]`, because each one comes from text I read on the cited page. What I could not check is listed in the last section.

**Total: 228 rule candidates.**

| Topic | Rules |
| - | - |
| Page structure and layout | 31 |
| Visual design (colour, type, icons, branding) | 18 |
| Actions and buttons | 15 |
| Tables and lists | 15 |
| Forms and saving | 17 |
| Empty states | 9 |
| Onboarding | 11 |
| App home page | 9 |
| Errors, alerts and feedback | 20 |
| Promotion, trust and dark patterns | 10 |
| Voice and tone | 13 |
| Content principles | 10 |
| Grammar and mechanics | 28 |
| Accessibility | 10 |
| Built for Shopify: extra requirements not covered above | 12 |

## Page structure and layout

- **LAY-01** `review` Build the page with the `s-page` component (or the title bar) so the title, breadcrumbs and page actions sit where the admin puts them. Source: [structure](https://shopify.dev/docs/apps/design/app-structure), [w-page](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page)
- **LAY-02** `review` Do not rebuild admin chrome (sidebar, top bar, search) inside the app body. Source: [structure](https://shopify.dev/docs/apps/design/app-structure)
- **LAY-03** `review` Use the app nav for the app's pages. Do not add horizontal navigation beside it. Source: [structure](https://shopify.dev/docs/apps/design/app-structure), [content](https://shopify.dev/docs/apps/design/content)
- **LAY-04** `review` Give every page a title that describes that page. Do not repeat the title as a heading under the title bar. Source: [w-page](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page), [content](https://shopify.dev/docs/apps/design/content)
- **LAY-05** `review` Add a breadcrumb when the page is part of a flow. Use exactly one breadcrumb link, because the admin title bar shows one. Source: [w-page](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page)
- **LAY-06** `review` Every sub-page has a back button to its parent page. (BFS 4.1.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **LAY-07** `review` Use the single-column layout (default page width `base`) for most pages, including the app home page. Source: [layout](https://shopify.dev/docs/apps/design/layout)
- **LAY-08** `review` Set page width `large` for dashboards (two or three equal grid columns) and for index pages with many columns. Source: [layout](https://shopify.dev/docs/apps/design/layout)
- **LAY-09** `review` Use a two-column layout for visual editors so the merchant sees the preview while editing. Use the settings template for settings pages. Source: [layout](https://shopify.dev/docs/apps/design/layout), [t-settings](https://shopify.dev/docs/api/app-home/latest/patterns/templates/settings)
- **LAY-10** `review` On detail pages, put the content that defines the resource in the primary column and status, metadata and summaries in the secondary column. Source: [t-details](https://shopify.dev/docs/api/app-home/latest/patterns/templates/details)
- **LAY-11** `review` The `aside` slot only renders at page width `base`. Do not put essential content there on other widths. Source: [w-page](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page)
- **LAY-12** `review` Lay out spacing on the 4px grid, using `s-stack` and `s-page` spacing, not hand-made margins. Source: [layout](https://shopify.dev/docs/apps/design/layout)
- **LAY-13** `review` Keep one information density on a page. Looser spacing for low density, tighter for high density, and no switching midway. Source: [layout](https://shopify.dev/docs/apps/design/layout)
- **LAY-14** `review` Put most content in cards or other containers that look like admin cards. Do not leave paragraphs of text on the bare page background. (BFS 4.1.1) Source: [layout](https://shopify.dev/docs/apps/design/layout), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **LAY-15** `lint` Give a section its title with the section `heading` property, not a separate heading placed above it. Source: [layout](https://shopify.dev/docs/apps/design/layout), [w-section](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section)
- **LAY-16** `review` Put anything that describes or acts on a whole section (status, actions, count) in the section header, not its body. Source: [t-home](https://shopify.dev/docs/api/app-home/latest/patterns/templates/homepage), [t-details](https://shopify.dev/docs/api/app-home/latest/patterns/templates/details), [w-section](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section)
- **LAY-17** `review` Nest sections at most 2 to 3 levels deep, and only where the hierarchy helps. Source: [w-section](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section)
- **LAY-18** `review` Put lists such as steps or news inside the section with dividers between rows, not a box around each row. Use bordered tiles only for stand-alone grid items. Source: [t-home](https://shopify.dev/docs/api/app-home/latest/patterns/templates/homepage)
- **LAY-19** `review` Do not show the same content twice on a page, or offer two ways to do the same task side by side. Source: [content](https://shopify.dev/docs/apps/design/content)
- **LAY-20** `review` Layout works on mobile. No whole-page horizontal scroll, no hidden content, and two columns stack into one. (BFS 4.1.1, 4.1.2) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [layout](https://shopify.dev/docs/apps/design/layout)
- **LAY-21** `review` Spacing and body text size are close to the admin's. No dark page backgrounds, and no serif or script font for most content. (BFS 4.1.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **LAY-22** `review` Switching tabs in a tab group never changes content above the tabs. (BFS 4.1.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **LAY-23** `review` The UI does not flicker, repeatedly load in and out, or shift content around. (BFS 4.1.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **LAY-24** `review` Use `s-app-nav` for the app's navigation. Highlight the parent nav item on sub-pages, and use no emoji in nav labels. (BFS 4.1.4) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **LAY-25** `review` Do not add a nav item that only points at the home page. The app name already does, through the App URL setting. (BFS 4.1.4) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **LAY-26** `review` Keep the app name short enough that it does not truncate in the pinned admin nav. (BFS 4.1.3) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **LAY-27** `review` Open full screen or the app window only from a button in the app body, never from the app nav. (APP STORE) Source: [structure](https://shopify.dev/docs/apps/design/app-structure)
- **LAY-28** `review` Use the app window only for focused tasks (complex editors, image editing, previews). Show primary navigation in its top bar, and do not duplicate primary actions. Source: [structure](https://shopify.dev/docs/apps/design/app-structure)
- **LAY-29** `review` When leaving the app window with unsaved changes, prompt to save. Do not add other interrupting confirmations. Source: [structure](https://shopify.dev/docs/apps/design/app-structure)
- **LAY-30** `review` In `s-modal`, use the `heading` attribute for the title and the action slots for buttons. Do not use the deprecated fullscreen bar. Use `s-app-window` instead. (BFS 4.1.6) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **LAY-31** `review` Do not put large forms in a fixed-size modal. Make a new page instead. Source: [forms](https://shopify.dev/docs/apps/design/user-experience/forms)

## Visual design (colour, type, icons, branding)

- **VIS-01** `review` Use Polaris components and tokens so the app matches the admin. Avoid custom styling where a component exists. Source: [design](https://shopify.dev/docs/apps/design), [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-02** `lint` Body text is neutral and legible (black or dark gray). Use colour roles only for status. Source: [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-03** `review` Use green only for positive or completed status. Do not use it to attract attention. Source: [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-04** `review` Use yellow for paused, incomplete or not-urgent attention. Do not use it for announcements. Source: [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-05** `review` Use orange for in-progress, pending or needs-attention status. Do not use it for "coming soon" or "under construction". Source: [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-06** `lint` Use red only for errors, blocked states and destructive actions. (BFS 4.3.3) Source: [visual](https://shopify.dev/docs/apps/design/visual-design), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **VIS-07** `review` Never use colour roles to tell categories apart. Set a badge tone from status, and show categories in a neutral chip or plain text. Source: [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-08** `review` Do not rely on colour alone for meaning. Pair it with text or an icon. Source: [visual](https://shopify.dev/docs/apps/design/visual-design), [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **VIS-09** `measure` Text contrast is at least 4.5:1 (WCAG 2.1 AA). (BFS 4.1.1) Source: [visual](https://shopify.dev/docs/apps/design/visual-design), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **VIS-10** `review` The page title is the largest heading on the page. Headings are bolder, larger, or both, and never marked only by colour or underline. Source: [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-11** `review` Use the `s-text` component for type so the hierarchy matches the admin. Source: [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-12** `review` In any group or list, either all items have an icon or none do. (BFS 4.1.1) Source: [visual](https://shopify.dev/docs/apps/design/visual-design), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **VIS-13** `review` Use icons to clarify actions or technical terms. Use the Polaris icon component where one fits. Source: [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-14** `review` Express brand with a light touch (illustration and imagery). Keep layouts and common components like cards the same as the admin. Source: [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-15** `review` Keep one illustration style across the app. Source: [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-16** `measure` App icon: PNG or JPG, 1200 by 1200 px, no rounded corners, artwork 10/16 to 12/16 of the width, 1/16 free margin, little text. Source: [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-17** `review` Do not use anything that could be mistaken for Shopify: its logo, a first-party-style icon gradient, the Sidekick icon, or its "magic" purple for AI features. (BFS 4.3.5) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [visual](https://shopify.dev/docs/apps/design/visual-design)
- **VIS-18** `review` Do not embed an external website as the app home, or make it look like your own marketing site. (BFS 3.1.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## Actions and buttons

- **ACT-01** `review` Use at most one primary action and three secondary actions per page, and only if they apply to the whole page. Source: [w-page](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page)
- **ACT-02** `review` Do not put actions at the bottom of a page. Source: [w-page](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page)
- **ACT-03** `review` A card or section has at most one primary-styled action. Source: [layout](https://shopify.dev/docs/apps/design/layout), [w-section](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section)
- **ACT-04** `review` A section header shows two actions inline at most. Extra ones roll into a More actions menu. Source: [w-section](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section)
- **ACT-05** `review` In a group of related actions, the most logical next action is the visually dominant one, and the others look different. (BFS 4.2.5) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **ACT-06** `review` Use primary buttons sparingly. Use secondary for support and tertiary for supplementary actions. Source: [w-button](https://shopify.dev/docs/api/app-home/latest/web-components/actions/button)
- **ACT-07** `review` Place buttons in the same spots across pages. Source: [w-button](https://shopify.dev/docs/api/app-home/latest/web-components/actions/button)
- **ACT-08** `review` Use the critical tone only for destructive actions that are hard to undo. Pair a destructive action with a cancel button and confirm it in a modal. Source: [w-button](https://shopify.dev/docs/api/app-home/latest/web-components/actions/button), [c-indextable](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table)
- **ACT-09** `lint` Button labels start with a strong verb in sentence case, with no punctuation and no needless articles (Save, Add tags). Source: [w-button](https://shopify.dev/docs/api/app-home/latest/web-components/actions/button), [content](https://shopify.dev/docs/apps/design/content)
- **ACT-10** `review` Each icon-only button has an `accessibilityLabel`. Source: [w-button](https://shopify.dev/docs/api/app-home/latest/web-components/actions/button), [w-section](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section)
- **ACT-11** `review` For async actions, use `loading` on the button, not `disabled`. If a button is disabled, show text saying why. Source: [w-button](https://shopify.dev/docs/api/app-home/latest/web-components/actions/button)
- **ACT-12** `review` Do not mix the primary action with unrelated actions such as marketing or support requests. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **ACT-13** `review` Row actions go in the last table cell as tertiary or icon-only buttons, or one button that opens a menu. No primary buttons in tables. Source: [layout](https://shopify.dev/docs/apps/design/layout)
- **ACT-14** `lint` Menu actions follow verb plus noun (Rename, Edit, Duplicate). The verb alone is fine when the context is clear. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **ACT-15** `review` Support CTAs sit in a consistent, discoverable but unobtrusive place (an app nav item, a footer link, or a floating button). Source: [apphome](https://shopify.dev/docs/apps/design/user-experience/app-home-page)

## Tables and lists

- **TAB-01** `review` Use `s-table` for simple summaries and the index table pattern for lots of data. Start index pages from the index template. Source: [layout](https://shopify.dev/docs/apps/design/layout), [t-index](https://shopify.dev/docs/api/app-home/latest/patterns/templates/resource-index), [c-indextable](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table)
- **TAB-02** `review` Set the index page width to `large`. Name the index route with a plural noun. Source: [layout](https://shopify.dev/docs/apps/design/layout), [t-index](https://shopify.dev/docs/api/app-home/latest/patterns/templates/resource-index)
- **TAB-03** `review` Give each row at most one severity signal (one badge with tone and icon). Do not repeat status as coloured text, a second icon or a second badge. Source: [layout](https://shopify.dev/docs/apps/design/layout)
- **TAB-04** `review` Use tables for structured, comparable records. Use a simpler list when there is nothing to compare. Source: [w-table](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table)
- **TAB-05** `review` Keep columns few. Reveal extra data on demand instead of adding columns. Source: [w-table](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table)
- **TAB-06** `review` Write short, descriptive column headers. Headers must still make sense as stacked key-value pairs on mobile. Source: [w-table](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table)
- **TAB-07** `review` Paginate beyond about 50 to 100 rows, or add search and filters. Source: [w-table](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table), [c-indextable](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table)
- **TAB-08** `review` Provide bulk selection with checkboxes. While rows are selected, show the count and bulk actions in the `filters` slot. Source: [c-indextable](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table)
- **TAB-09** `review` Confirm destructive bulk actions in a modal and show a toast when a bulk action finishes. Source: [c-indextable](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table)
- **TAB-10** `review` Rows that open a detail page use `href` on the row, and the click target is the row's primary action only. Source: [c-indextable](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table), [w-table](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table)
- **TAB-11** `review` Show an empty state inside the table body when a query returns nothing. Source: [w-empty](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state), [t-index](https://shopify.dev/docs/api/app-home/latest/patterns/templates/resource-index)
- **TAB-12** `review` Badges are for system status only: 1 to 2 words, past tense (Refunded), same tone for the same status everywhere. Never for merchant tags or removable items. Source: [w-badge](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/badge)
- **TAB-13** `review` Put the badge in its own column in tables and near the title in lists. Use `base` size in tables and lists. Source: [w-badge](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/badge)
- **TAB-14** `review` The table has no built-in sorting, search or sticky header. Build them yourself where merchants need them. Source: [w-table](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table)
- **TAB-15** `lint` Lists: a full-sentence lead-in with a colon, every item starts with a capital, no trailing commas or semicolons, and don't mix single words and full sentences. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)

## Forms and saving

- **FRM-01** `review` Save forms through the App Bridge save bar. A form with its own Save button instead of the save bar fails review. (BFS 4.1.5) Source: [forms](https://shopify.dev/docs/apps/design/user-experience/forms), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [w-savebar](https://shopify.dev/docs/api/app-home/latest/apis/save-bar)
- **FRM-02** `review` While the save bar shows, the merchant cannot leave the form without choosing Save or Discard. (BFS 4.1.5) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **FRM-03** `review` Use either `data-save-bar` on the form or the programmatic save bar for a form. Never both. Source: [w-savebar](https://shopify.dev/docs/api/app-home/latest/apis/save-bar)
- **FRM-04** `review` Do not auto-save or validate continuously. It clashes with the standard admin save flow. Source: [forms](https://shopify.dev/docs/apps/design/user-experience/forms)
- **FRM-05** `review` Space forms with `s-stack`. Source: [forms](https://shopify.dev/docs/apps/design/user-experience/forms)
- **FRM-06** `review` Use progressive disclosure when fields depend on other values. Source: [forms](https://shopify.dev/docs/apps/design/user-experience/forms)
- **FRM-07** `review` With more than five inputs, split the form into titled sections in one card, or into several cards with headers. Never one big complex form. (BFS 4.3.4) Source: [forms](https://shopify.dev/docs/apps/design/user-experience/forms), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **FRM-08** `review` Give each object its own page for editing, like the admin does for a product or variant. Source: [forms](https://shopify.dev/docs/apps/design/user-experience/forms)
- **FRM-09** `review` In the settings template, make each group of settings a section. Use `subheading` to say what it controls, not a paragraph in the body. Source: [t-settings](https://shopify.dev/docs/api/app-home/latest/patterns/templates/settings)
- **FRM-10** `review` Show errors under the field, in red text, and only after focus leaves the field. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **FRM-11** `review` No field shows an error before the merchant touches it. A red field always has an error message. (BFS 4.2.4) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **FRM-12** `review` Every field label has enough context (a "Time" field says which unit). (BFS 4.2.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **FRM-13** `review` Address forms use this order: name, address, apartment (optional), city, then country, province, postal code. No extra fields. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **FRM-14** `lint` Do not end the lead-in text of a radio or checkbox group with a colon. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **FRM-15** `review` A consent checkbox uses "I agree to...", not "You agree to...". Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **FRM-16** `lint` Do not put an ellipsis in placeholder text. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics), [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **FRM-17** `review` Ask for merchant information only when needed, and say why. Source: [apphome](https://shopify.dev/docs/apps/design/user-experience/app-home-page), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## Empty states

- **EMP-01** `review` Use `s-empty-state` anywhere a resource can be blank (list, table, unconfigured feature, filter with no results). Source: [w-empty](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state)
- **EMP-02** `review` The heading names the cause. The action names the next step. "No products" alone is not enough. Source: [w-empty](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state)
- **EMP-03** `review` Put the action that fixes the empty state in `primary-action`. Only one alternative goes in `secondary-actions`. Source: [w-empty](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state)
- **EMP-04** `review` Write different copy for "nothing exists yet" and "filter matched nothing". The second tells how to change the filter. Source: [w-empty](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state)
- **EMP-05** `review` The graphic is optional and is one icon or image. Skip it in dense views. Source: [w-empty](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state)
- **EMP-06** `review` Empty states in conversational areas use articles in headings (Secure your account with two-step authentication). Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **EMP-07** `review` An admin block extension has an empty state that says what the block does and what data it will show. Source: [structure](https://shopify.dev/docs/apps/design/app-structure)
- **EMP-08** `review` Make empty-state buttons do the real task, for example opening Shopify's own create flow through the Intents API. Source: [t-index](https://shopify.dev/docs/api/app-home/latest/patterns/templates/resource-index)
- **EMP-09** `review` For a non-empty status message, use a banner, not an empty state. Source: [w-empty](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state)

## Onboarding

- **ONB-01** `review` Onboarding is short and gets the merchant to a finished state. Use at most five steps. (BFS 4.2.2) Source: [apphome](https://shopify.dev/docs/apps/design/user-experience/app-home-page), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **ONB-02** `review` Onboarding is easy to find: not collapsed, not off screen. (BFS 4.2.2) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **ONB-03** `review` Build setup as a checklist with discrete steps that mark themselves complete, plus a progress indicator. Source: [apphome](https://shopify.dev/docs/apps/design/user-experience/app-home-page), [c-setup](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/setup-guide)
- **ONB-04** `review` Each setup step has a heading, a short description, and an action button that goes to the right page. Source: [c-setup](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/setup-guide)
- **ONB-05** `review` Let merchants finish onboarding later, and make non-essential onboarding dismissible. Source: [apphome](https://shopify.dev/docs/apps/design/user-experience/app-home-page)
- **ONB-06** `review` After setup is done, merchants can remove the onboarding UI. (BFS 4.2.2) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **ONB-07** `review` Never present installing another app as a required onboarding step. (BFS 4.2.2) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **ONB-08** `review` Every question asked during onboarding has a short reason, such as "We'll use this to recommend templates". (BFS 4.2.2) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **ONB-09** `review` Merchants start using the app straight after install. No extra sign-up or login (the B2B contract case is an exception). (BFS 3.1.3) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **ONB-10** `review` Offer both step-by-step guidance and a way for merchants to explore alone. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **ONB-11** `review` Explain why a task matters, not only how to do it. Break big tasks into steps with one focus each. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone), [content](https://shopify.dev/docs/apps/design/content)

## App home page

- **HOM-01** `review` The home page gives status updates, lets merchants act on immediate needs, and has clear CTAs. Source: [apphome](https://shopify.dev/docs/apps/design/user-experience/app-home-page)
- **HOM-02** `review` The home page clearly says whether the app is set up and working, and how well it performs where possible. (BFS 4.2.3) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [apphome](https://shopify.dev/docs/apps/design/user-experience/app-home-page)
- **HOM-03** `review` Show key metrics on the home page. If reports live on an external site, include a simplified version in the admin. (BFS 3.1.4) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [integrating](https://shopify.dev/docs/apps/build/integrating-with-shopify)
- **HOM-04** `review` If the app uses a theme app block or embed, show its activation status on the home page (use `app.extensions()`). (BFS 4.2.3) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **HOM-05** `review` After dismissing everything dismissible, the home page still has live content, not just links or a welcome message. (BFS 4.2.3) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **HOM-06** `review` Do not open the home page with a text-heavy welcome card of multiple paragraphs. (BFS 4.3.4) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **HOM-07** `review` Build each home card as a section with `heading`, and `subheading` for supporting text. Setup progress goes in `supplemental`. Source: [t-home](https://shopify.dev/docs/api/app-home/latest/patterns/templates/homepage)
- **HOM-08** `review` Connection settings for third-party services live inside the admin, with connect and disconnect available at any time. (BFS 3.1.5) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [integrating](https://shopify.dev/docs/apps/build/integrating-with-shopify)
- **HOM-09** `review` Merchants finish primary workflows inside the admin, without going to an outside site. (BFS 3.1.2) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [integrating](https://shopify.dev/docs/apps/build/integrating-with-shopify)

## Errors, alerts and feedback

- **ERR-01** `review` Pick the alert type by source: banner for page or section messages, inline for fields and list items, toast for short success confirmations. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **ERR-02** `review` Put an error as close to the problem as possible. Errors for a card, section or modal go near the top of that element. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **ERR-03** `review` Errors are red, tell the merchant what happened, and offer a way forward. (BFS 4.2.4) Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **ERR-04** `review` Never show an error that disappears on its own. Do not use a toast for an error, except persistent ones like lost connection. (BFS 4.2.4) Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **ERR-05** `review` A form error appears under the related field, not at the top of the page. (BFS 4.2.4) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **ERR-06** `review` Do not use a modal for error messages unless the modal itself has the error. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **ERR-07** `review` Use a critical (red) banner only for problems that block the task. Include troubleshooting steps and a way to get support. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **ERR-08** `review` Warning banners are yellow, used on purpose, and have a clear next step. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts), [w-banner](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/banner)
- **ERR-09** `review` Info banners are blue and low priority. Dismissible unless the merchant must act, and a dismissed banner does not return in the same session. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **ERR-10** `review` Success banners (green) are only for delayed or persistent results, or ones with a CTA. Otherwise use a toast. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **ERR-11** `review` Toasts: top centre, non-critical, confirm one action, three words or fewer. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **ERR-12** `review` Do not stack two or more banners close together on a page or in one card. (BFS 4.3.4) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [w-banner](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/banner)
- **ERR-13** `review` One banner carries one message or one required action. Keep it short. Include a CTA on info, warning and critical banners. Source: [w-banner](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/banner)
- **ERR-14** `review` In lists, flag exceptions with a badge that pairs colour with an icon and leads with what went wrong. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **ERR-15** `lint` Do not use scary or technical words in errors, such as "bad request", "forbidden", "fatal", "invalid". Do not show error codes unless merchants know them. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone), [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **ERR-16** `lint` Do not use humour, idioms or hard-to-translate phrasing in errors. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **ERR-17** `review` Say what is wrong and how to fix it, with the exact value or limit when you can. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **ERR-18** `review` For serious problems, say the business impact plainly, apologise within reason if at fault, and give steps. If there is no fix, say so and say what you are doing. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **ERR-19** `review` Do not ask merchants to "just trust" a problem is fine. Give data or context. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **ERR-20** `review` Where possible, fix the problem for the merchant automatically. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)

## Promotion, trust and dark patterns

- **TRU-01** `review` Promotional content is dismissible, and does not come back after dismissal. (BFS 4.3.6) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **TRU-02** `review` Put promotion in a dismissible container at the bottom of the home page, or on its own page. Do not repeat the same promo on every page. Source: [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts), [c-appcard](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/app-card)
- **TRU-03** `review` Do not promise or hint at merchant outcomes ("increase your sales by 18%"). (BFS 4.3.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **TRU-04** `review` No countdown timers, guilt or shame wording on buttons, or rewards for 5-star reviews. (BFS 4.3.2) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [alerts](https://shopify.dev/docs/apps/design/user-experience/alerts)
- **TRU-05** `review` No modal or popover opens on page load, after a delay, or after an unrelated action. (BFS 4.3.3) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **TRU-06** `review` No large banner or card animates in, and nothing wiggles or pulses to attract attention. (BFS 4.3.3) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **TRU-07** `review` Plan-gated features are disabled both visually and functionally, with a short subdued note saying an upgrade is needed and which tier. Plus-only features are hidden for other merchants. (BFS 4.3.7) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **TRU-08** `review` If you show another app's star rating, it matches its App Store rating. (BFS 4.3.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **TRU-09** `review` Admin extensions never show promotions, app ads or review requests. Source: [structure](https://shopify.dev/docs/apps/design/app-structure)
- **TRU-10** `review` Announcements of new features explain benefits specifically and let merchants dismiss them or postpone ("Remind me later"). Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)

## Voice and tone

- **VOI-01** `review` Sound like the Shopify admin: plain-spoken business casual, not pretentious, not overly playful. Same voice everywhere in the app. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone), [content](https://shopify.dev/docs/apps/design/content)
- **VOI-02** `review` Be honest about mistakes, including the app's own. Be direct, not cold. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **VOI-03** `review` Offer encouragement and practical advice. Do not over-explain. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **VOI-04** `lint` Avoid generalising words about success ("every", "all", "most"). Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone), [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **VOI-05** `review` Be specific about benefits without making them sound better than they are. Do not oversell or overpromise. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **VOI-06** `review` Teach the why and how. Do not talk down to merchants or be overly prescriptive ("you need at least 10 products"). Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **VOI-07** `review` Never tell merchants how they feel. Focus on the situation, not the emotion. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **VOI-08** `review` Everyday tasks: say the simplest thing, or use an icon. No intimidating technical wording, and no filler text. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **VOI-09** `review` Use matching wording for matching actions ("Delete product", "Delete collection"). Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **VOI-10** `review` Confirm routine saves briefly ("Product saved"), ideally in a toast. Do not call simple actions "successes" ("You successfully added..."). Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **VOI-11** `review` Do not congratulate on routine steps. Celebrate only rare, truly big moments, and never take credit for the merchant's win. Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **VOI-12** `review` When motivating action, give the next step and why. Do not promise outcomes ("You're just a few steps away from your first order"). Source: [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)
- **VOI-13** `review` Match tone to the situation: errors are more direct than onboarding tips. Source: [content](https://shopify.dev/docs/apps/design/content), [voice](https://shopify.dev/docs/apps/design/content/voice-and-tone)

## Content principles

- **CON-01** `review` Write plain language, around US grade 7. No jargon, idioms or ironic phrasing, because many merchants read in a second language. Source: [content](https://shopify.dev/docs/apps/design/content)
- **CON-02** `review` Make content scannable: headings, bullets, short sentences. No large blocks of text. Source: [content](https://shopify.dev/docs/apps/design/content), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **CON-03** `lint` Use one term per concept and action. Remove synonyms (Upload image vs Add photos). Source: [content](https://shopify.dev/docs/apps/design/content)
- **CON-04** `lint` CTAs start with a strong verb in active voice. Source: [content](https://shopify.dev/docs/apps/design/content)
- **CON-05** `review` Prioritise the most important information and tasks. Break complicated tasks into single-action steps. Source: [content](https://shopify.dev/docs/apps/design/content)
- **CON-06** `review` Guide, do not prescribe. Give enough information for the merchant to decide. Source: [content](https://shopify.dev/docs/apps/design/content)
- **CON-07** `review` No prominent spelling or grammar errors in headings, nav items or CTAs. Every phrase has enough context to understand. (BFS 4.2.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **CON-08** `review` Avoid links. Merchants know where the help centre is. If one is needed, put it in the flow of a sentence, as an info icon, or as a single "Learn more" link. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **CON-09** `lint` Link text is never "click here" or "here". At most one "Learn more" link per screen. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **CON-10** `lint` Keep punctuation outside the link unless the link is a full sentence. A question mark stays inside. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)

## Grammar and mechanics

- **GRM-01** `lint` American English spelling (Color, Center, Canceled). Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics), [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **GRM-02** `lint` Sentence case for headings, subheadings, buttons, card titles and email subjects. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-03** `lint` Capitalise proper and Shopify-unique product names. Keep ordinary feature words lowercase (blogs, navigation, admin, page). Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-04** `lint` Use contractions (can't, it's, you're). Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-05** `lint` Use bold rarely. Never as a heading, on proper nouns, merchant input or checkbox titles. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-06** `lint` Headings are informative, short, one sentence, and have no ending punctuation. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-07** `lint` Do not use periods in interface copy of a single sentence. Use them when there are two or more sentences. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-08** `lint` Avoid exclamation marks. At most one per page, only for truly exciting moments. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-09** `lint` Avoid question marks. Reword to a statement, and only ask when the answer is unknown. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-10** `lint` Avoid colons and semicolons in sentences. Use a colon to introduce a bulleted list. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-11** `lint` No ampersands. Write "and". Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-12** `lint` Use the Oxford comma in sentences with three or more items. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-13** `lint` Use curly quotes and curly apostrophes, never straight ones. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-14** `lint` Use the single ellipsis character, never three periods. Use ellipses only for truncation, not trailing off. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-15** `lint` Em dashes only when two sentences would not be clearer, and without spaces. En dash without spaces for ranges (5–10). Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-16** `lint` Hyphenate compound modifiers before a noun (high-risk order). Write "ecommerce" and "email" without a hyphen. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-17** `lint` Put merchant input in quotation marks when it appears in running text ("cat shirt"). Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-18** `lint` Use numerals (5 orders), commas from four digits (12,000), and do not shorten numbers (12 k). Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-19** `lint` Dates: full month name (December 11, 2024) or three-letter month if tight (Dec 11, 2024). No numeric-only dates, no 1st/2nd/3rd. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-20** `lint` Time: 12-hour clock with a lowercase "am" or "pm" after a space (12:35 pm). Join date and time with "at". Show a time zone only when needed. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-21** `lint` Relative timestamps: "Just now", "13 minutes ago", "Yesterday at 10:30 am", "Friday at 10:30 am", "Aug 14 at 10:30 am", "Aug 14, 2016". Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-22** `lint` Currency code goes after the amount ($10,000 USD). Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-23** `lint` Units: a space before the unit, no plural (4 lb), one unit at the end of a series, decimals not fractions. Metric except in the US, Liberia and Myanmar. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-24** `lint` Ranges: "$50.00 and up" or "100 or more", never "$50+" or ">100". Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-25** `review` Address merchants as "you", not "I" or "my" (except consent checkboxes). Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-26** `review` Name the app on first reference. Use "we" only after that in the same section. Do not repeat the app name needlessly. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics), [content](https://shopify.dev/docs/apps/design/content)
- **GRM-27** `lint` Spell out a country name used as a noun (the United States). Use "US" only as an adjective ("US currency"). Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)
- **GRM-28** `review` Let the platform localise dates, numbers and time where it can (`Intl.DateTimeFormat` for time). The US-English rules above are the base. Source: [grammar](https://shopify.dev/docs/apps/design/content/grammar-and-mechanics)

## Accessibility

- **ACC-01** `review` Every link, button, dropdown and form control works by keyboard, with a visible focus indicator. Nothing depends on hover. Source: [a11y](https://shopify.dev/docs/apps/build/accessibility)
- **ACC-02** `lint` Use heading tags in order, one `h1` for the page topic. Headings are for structure, not styling. Source: [a11y](https://shopify.dev/docs/apps/build/accessibility)
- **ACC-03** `lint` Use `a` for navigation and `button` for actions. Source: [a11y](https://shopify.dev/docs/apps/build/accessibility)
- **ACC-04** `review` Link text alone makes the destination clear. A link that opens a new window warns about it. Source: [a11y](https://shopify.dev/docs/apps/build/accessibility)
- **ACC-05** `lint` Every form field has a label. Error text is tied to its input with `aria-describedby`, and errors are announced. Source: [a11y](https://shopify.dev/docs/apps/build/accessibility)
- **ACC-06** `lint` Every `img` has `alt`. Decorative images use `alt=""`. Source: [a11y](https://shopify.dev/docs/apps/build/accessibility)
- **ACC-07** `review` Modals move focus in, trap it, close on Esc, and return focus to the opener. Source: [a11y](https://shopify.dev/docs/apps/build/accessibility)
- **ACC-08** `measure` Touch targets on primary controls are at least 44 by 44 px. Source: [a11y](https://shopify.dev/docs/apps/build/accessibility)
- **ACC-09** `lint` Use no positive `tabindex` and no `autofocus`. Media respects `prefers-reduced-motion`. Source: [a11y](https://shopify.dev/docs/apps/build/accessibility)
- **ACC-10** `lint` Data tables use real table markup with header cells scoped to columns or rows. Source: [a11y](https://shopify.dev/docs/apps/build/accessibility)

## Built for Shopify: extra requirements not covered above

- **BFS-01** `measure` Largest Contentful Paint is 2.5 s or less at the 75th percentile (needs the latest App Bridge). (BFS 2.1.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **BFS-02** `measure` Cumulative Layout Shift is 0.1 or less at the 75th percentile. (BFS 2.1.2) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **BFS-03** `measure` Interaction to Next Paint is 200 ms or less at the 75th percentile. (BFS 2.1.3) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **BFS-04** `review` Embed the app with the latest App Bridge script in the `<head>` of every document. Use ID token authentication. (BFS 3.1.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **BFS-05** `review` Primary buttons use the Polaris colour, not green or purple. Button styles match the admin. (BFS 4.1.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **BFS-06** `review` No UI that looks buggy or unpolished. (BFS 4.1.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **BFS-07** `review` If merchants customise something visual, they see a live preview, and on desktop they see the controls and the preview at the same time. (BFS 4.2.6) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [layout](https://shopify.dev/docs/apps/design/layout)
- **BFS-08** `review` On mobile, no content is unreachable (collapsed with no way to expand, or cut off). (BFS 4.1.2) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **BFS-09** `review` Setup of the core workflow is clear and free of bugs, and any error message makes the fix obvious. (BFS 4.2) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **BFS-10** `review` Do not overwhelm: no poorly grouped forms, walls of text, or several banners. (BFS 4.3.4) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **BFS-11** `review` If the app puts anything in a store theme, use theme app extensions so uninstall removes it cleanly. (BFS 3.2.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
- **BFS-12** `review` The app also meets the App Store requirements checklist and is audited on it when applying. (BFS 1.1.1) Source: [bfs](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## Source pages read

Starting pages (all read in full):

- design: https://shopify.dev/docs/apps/design
- visual: https://shopify.dev/docs/apps/design/visual-design
- layout: https://shopify.dev/docs/apps/design/layout
- structure: https://shopify.dev/docs/apps/design/app-structure
- content: https://shopify.dev/docs/apps/design/content
- voice: https://shopify.dev/docs/apps/design/content/voice-and-tone
- grammar: https://shopify.dev/docs/apps/design/content/grammar-and-mechanics
- bfs: https://shopify.dev/docs/apps/launch/built-for-shopify/requirements

Pages followed from those (read in full unless noted):

- alerts: https://shopify.dev/docs/apps/design/user-experience/alerts
- forms: https://shopify.dev/docs/apps/design/user-experience/forms
- apphome: https://shopify.dev/docs/apps/design/user-experience/app-home-page
- a11y: https://shopify.dev/docs/apps/build/accessibility
- integrating: https://shopify.dev/docs/apps/build/integrating-with-shopify
- patterns: https://shopify.dev/docs/api/app-home/latest/patterns
- t-home: https://shopify.dev/docs/api/app-home/latest/patterns/templates/homepage
- t-index: https://shopify.dev/docs/api/app-home/latest/patterns/templates/resource-index
- t-details: https://shopify.dev/docs/api/app-home/latest/patterns/templates/details
- t-settings: https://shopify.dev/docs/api/app-home/latest/patterns/templates/settings
- c-indextable: https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table
- c-setup: https://shopify.dev/docs/api/app-home/latest/patterns/compositions/setup-guide
- c-appcard: https://shopify.dev/docs/api/app-home/latest/patterns/compositions/app-card
- w-page: https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/page
- w-section: https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/section
- w-table: https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table
- w-button: https://shopify.dev/docs/api/app-home/latest/web-components/actions/button
- w-banner: https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/banner
- w-badge: https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/badge
- w-empty: https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state
- w-savebar: https://shopify.dev/docs/api/app-home/latest/apis/save-bar

For the web component and pattern pages I read the introduction, the "Best practices" and "Limitations" sections, and the pattern prose. I skimmed the code examples only.

## Conflicts, gaps and unverified

- BFS "contextual save bar" (4.1.5) and the forms page "Data Save Bar" are the same App Bridge save bar. I treated them as one.
- The grammar page lists "Forgot password?" as a good link and "Reset password?" as a bad question. Its own question-mark section prefers "Forgot?". Minor tension, so rule GRM-09 follows the question-mark section.
- The forms page asks for no auto-save and no continuous validation, while the alerts page says inline errors show after the field loses focus. These agree if validation runs on blur, which is how I wrote FRM-10.
- The onboarding URL (`/docs/apps/design/user-experience/onboarding`) returned the same page as `app-home-page` (same byte size). I cited `app-home-page`. I did not confirm it is a redirect.
- Guessed pages for empty states, tables, actions, navigation, modals, loading and data visualisation under `/docs/apps/design/user-experience/` returned 404. Empty-state, table and action rules therefore come from the component and pattern pages, not from a design-guideline page.
- No guideline found for loading or skeleton states, or for pagination and filter copy. This is a gap in what I read, not proof that Shopify has none.
- Not read: polaris.shopify.com (illustration and token guidance), the App Store requirements checklist, the BFS changelog, the metrics-card, callout-card, footer-help, interstitial-nav, resource-list and account-connection compositions, and the full property lists of each web component.
- Numeric BFS thresholds (Web Vitals, install counts) can change. Re-read the BFS page before relying on them. BFS rule numbers are from the page as read on 2026-12-10.
- Rules about the app icon (VIS-16) and BFS-12 are listed for completeness. They apply to the listing and App Store review, not to a page template.
- The accessibility page mixes storefront items (prices, slideshows) with admin items. I kept only admin-relevant ones.
- Lint-ability is my judgement of how checkable a rule is. It is not from Shopify.
