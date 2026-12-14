# Which templates Polish should add next

Opened in this session on 15 December 2026. Facts below cite a Shopify URL or a file in this repo. Anything not tied to one of those is marked unverified.

Shopify publishes four App Home page templates and ten compositions, plus Built for Shopify requirements that those patterns claim to meet. Polish already ships five admin templates and five POS templates. The next admin work is the homepage, a create form, a resource-picker flow, a bulk import, and a report page. The next POS work is a cart line item action and an order return action. Receipt, return, and exchange targets are not on the POS targets index.

## 1. Coverage

Source for the catalogue: [Patterns](https://shopify.dev/docs/api/app-home/latest/patterns). That page lists four templates (Homepage, Index, Details, Settings) and these compositions: account connection, app card, callout card, footer help, index table, interstitial nav, media card, metrics card, resource list, and setup guide. The setup guide's title is clipped in the index fetch ("Guide merchants through onboarding…"); its page is [Setup guide](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/setup-guide).

Our five admin templates, from `lib/polish/templates/registered-templates.ts`:

| Shopify pattern | What it is | Our template |
| --- | --- | --- |
| [Homepage](https://shopify.dev/docs/api/app-home/latest/patterns/templates/homepage) | Route `app._index.jsx`. Status, metrics, attention, onboarding. | Not covered. `onboarding` is only the setup guide on a home page (`lib/polish/templates/onboarding-template.ts`). |
| [Index](https://shopify.dev/docs/api/app-home/latest/patterns/templates/resource-index) | Route `app.[resources].jsx`. Search, filter, bulk actions. | `list-page`. Notes say it is built from the Index template and the Index table composition (`lib/polish/templates/list-page-template.ts`). |
| [Details](https://shopify.dev/docs/api/app-home/latest/patterns/templates/details) | Route `app.[resource].$id.jsx`. Two columns, save and discard. | `detail-page`, for a resource that already exists (`lib/polish/templates/detail-page-template.ts`). Creating a resource is a stated use case of this template and is not a state we ship. |
| [Settings](https://shopify.dev/docs/api/app-home/latest/patterns/templates/settings) | Route `app.settings.jsx`. Grouped options, save bar. | `settings-page` (`lib/polish/templates/settings-page-template.ts`). |
| [Index table](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table) | Search, sort, filters, bulk actions, pagination. | `list-page`, including optional saved views. |
| [Setup guide](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/setup-guide) | Checklist, progress, dismiss. | `onboarding`. |
| [Account connection](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/account-connection) | Connect and disconnect, confirm in a modal. | `settings-page` connected-account section (`registry/extend-shopify/blocks/settings-page/settings-page-sections.tsx`). |
| [Interstitial nav](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/interstitial-nav) | Rows that drill into sub-pages. | `settings-page` preferences section, same file. |
| [Footer help](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/footer-help) | One line and a link at the bottom. Components: link, stack, text. | The link is on `detail-page` and `settings-page` (kept exception `CON-08` in both catalogue entries). `list-page` does not include it. |
| [Resource list](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/resource-list) | Compact rows, search, filters, selection. Recommended on Details. APIs: Modal, Navigation, Resource Picker, Toast. | Not covered. The customers block on `detail-page` is an `s-table`, not this composition (`registry/extend-shopify/blocks/detail-page/customers-section.tsx`). |
| [Metrics card](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/metrics-card) | Numbers and trend badges. Recommended on Index. | Not covered. Index also recommends it, and `list-page` does not render it. |
| [Callout card](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/callout-card) | One feature, illustration, action, dismiss. Toast on dismiss. | Not covered. |
| [Media card](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/media-card) | Tappable image plus a footer action. | Not covered. |
| [App card](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/app-card) | One clickable tile to the App Store. No button inside the clickable. | Not covered. |
| Empty state. Not a template or a composition on the patterns index. The Index template uses one when no resource has been created yet ([Index](https://shopify.dev/docs/api/app-home/latest/patterns/templates/resource-index)). | `empty-state` for pages that are not list pages, and the empty states inside `list-page` (`lib/polish/templates/empty-state-template.ts`). |

### Built for Shopify

[Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), read this session:

- 2.1.1 to 2.1.3: Largest Contentful Paint, Cumulative Layout Shift, Interaction to Next Paint. Our rules `BFS-01` to `BFS-03` (`registry/extend-shopify/polish/rules/design.md`). No template measures them.
- 3.1.1: embed with the latest App Bridge. `BFS-04`.
- 3.1.2: primary workflows stay in the admin. `HOM-09`.
- 3.1.4: key metrics on the home page, and a simplified report in the admin when the real report lives elsewhere. `HOM-03`. No template shows metrics.
- 3.1.5: third-party connections inside the admin, connect and disconnect at any time. `HOM-08`. `settings-page` shows this.
- 4.1.1 and 4.1.2: familiar admin, and mobile (no page-wide horizontal scroll, columns stack). `LAY-20`, `LAY-21`, `BFS-05`, `BFS-06`, `BFS-08`.
- 4.1.5: contextual save bar, and the merchant cannot leave while it is showing. `FRM-01`, `FRM-02`. `detail-page` and `settings-page`.
- 4.2.2: concise onboarding, at most the guidance in the rejection list (hard to find, asks for another app, no way to remove it, questions without a reason). `ONB-01` to `ONB-11`. `onboarding`.
- 4.2.3: the home page says whether the app is working, shows metrics when there are obvious ones, shows theme-extension status through `app.extensions()`, and still has live content after every dismissible is dismissed. `HOM-02`, `HOM-04`, `HOM-05`. Not covered, apart from `HOM-05` on the onboarding page after the guide is dismissed.
- 4.2.4: errors are red, stay on screen, sit on the field, and do not show before the merchant touches the field. `FRM-10`, `FRM-11`, `ERR-*` on `detail-page` and `settings-page`.
- 4.3.4: do not overwhelm (ungrouped forms, walls of text, several banners). `FRM-07`, `HOM-06`, `BFS-10`.

The patterns index says each pattern satisfies Built for Shopify "out of the box". That claim is the patterns page's, not a separate audit.

## 2. Five admin templates to add

Ranked by how often a Shopify admin app needs the page, and by how badly the five we have miss it. Each pick is a page an agent would otherwise invent.

### 1. Home page

Every app opens on this route, and Built for Shopify rejects a home page with no metrics and a home page that is only a welcome card (`HOM-02`, `HOM-03`, `HOM-05`, `HOM-06`). We ship the setup guide and nothing under it.

**Source.** [Homepage](https://shopify.dev/docs/api/app-home/latest/patterns/templates/homepage). Route `app._index.jsx`.

**Components the page lists.** Badge, banner, box, button, clickable, divider, grid, heading, icon, link, paragraph, section, stack, text. The example uses `s-page`, `s-button` in `primary-action` and `secondary-actions`, `s-banner`, `s-link`, `s-section`, and (in the metrics and card compositions it points at) `s-grid`, `s-clickable`, `s-heading`, `s-stack`, `s-text`, `s-badge`, `s-divider`. Recommended compositions: app card, callout card, media card, setup guide, footer help. The example on the page is an upgrade banner, a setup guide, metrics, a callout card, a template grid, a news list, and featured apps. Reuse `onboarding` for the guide. Do not rebuild it.

**APIs the page lists.** Navigation API and Toast API. The metrics card navigates with `href` on `s-clickable` ([Metrics card](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/metrics-card)). The callout card uses the Toast API when dismissed ([Callout card](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/callout-card)). The app card uses `href` to the App Store ([App card](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/app-card)). Theme-extension status uses `app.extensions()` (`HOM-04`, [Built for Shopify 4.2.3](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)).

**Regions.**

- Page heading and page actions: one primary (`Create …`), at most two secondary. `ACT-01`.
- One banner. The example comment says only one banner at a time.
- Setup guide section: progress in `supplemental`, dismiss in `secondary-actions`, steps as rows with dividers. `HOM-07`, and the onboarding rules.
- Metrics section: no visible heading, so `accessibilityLabel` is required. The homepage page says so.
- Callout, media tiles, news rows, app tiles. App tiles are one `s-clickable` and hold no button of their own (homepage example text).
- Footer help, from the recommended list, even though the example's opening paragraph does not mention it.

**States.** Loading (spinner plus the name of what is loading, as `detail-page` does). Fresh install: guide open, metrics empty or absent, page still useful. Working: metrics and one attention banner. Guide dismissed, callout dismissed, apps dismissed: live content remains (`HOM-05`). Metrics failed: one critical banner and a retry, not a toast (`ERR` rules; Built for Shopify 4.2.4 says an error toast disappears). Partial: metrics loaded and the news list failed, or the reverse. Worst case: long metric labels, large numbers, many news rows, long app names.

**Rules it should show.** `HOM-01`, `HOM-02`, `HOM-03`, `HOM-04`, `HOM-05`, `HOM-06`, `HOM-07`, `ACT-01`, `LAY-20`, `BFS-08`, `BFS-10`, `EMP-01` to `EMP-04` for an empty metric or an empty news list, `ERR-13` for the failure banner, `ONB-01` to `ONB-11` by embedding the existing guide, `CON-08` for the single footer link, `GRM-02`, `DES-11`, `DES-35`, `DES-36`. `HOM-09` if a metric links out of the admin: the simplified numbers stay here.

**Sample copy.**

| Role | Text |
| --- | --- |
| heading | Home |
| button | Create price list |
| button | Browse price lists |
| heading | Setup guide |
| label | 2 of 4 steps completed |
| heading | Price lists this week |
| label | Price lists |
| body | 12 |
| label | Customers on a list |
| body | 48 |
| heading | Import your prices |
| body | A CSV can fill a price list you already created |
| button | Import prices |
| label | Dismiss import prices |
| heading | News |
| body | Learn more about price lists. |

**Pitfalls.** A home page that is only the setup guide fails 4.2.3 once the guide is dismissed (`HOM-05`). Several banners at once fail `BFS-10`. An upgrade banner that sends the merchant to a plan grid we drew ourselves fights Shopify App Pricing (see the pricing note below); the homepage example's "Upgrade" link is a banner, not a plan page. App cards that also contain an Install button make two targets in one tile; the app card page says the clickable holds no button of its own. Metrics with no `accessibilityLabel` fail the homepage instructions. Dismiss state stored only in the browser comes back on another device; `onboarding` already says to store that on the backend.

### 2. Create form

`detail-page` is the `$id` route: it loads a record, and it offers Duplicate and Delete (`registry/extend-shopify/blocks/detail-page/detail-page.tsx`). The Details template's use cases include creating as well as editing ([Details](https://shopify.dev/docs/api/app-home/latest/patterns/templates/details)). Agents copy the detail page onto a create route and leave Delete on an object that does not exist yet. The field types on that template which our detail sections do not render are a text area and a url field. `s-text-area` already exists in `registry/extend-shopify/ui/form-fields.tsx` and is unused by the detail sections. The details page labels a component "Urlfield"; the exact `s-*` tag was not in the excerpt read here. Unverified tag name.

**Source.** Same Details template. Forms guidance: one page per object, more than five fields go in titled sections, progressive disclosure when fields depend on each other, no auto-save ([Forms](https://shopify.dev/docs/apps/design/user-experience/forms)). Save bar: [Save Bar API](https://shopify.dev/docs/api/app-home/latest/apis/user-interface-and-interactions/save-bar-api) and [Save bar](https://shopify.dev/docs/api/app-home/latest/app-bridge-web-components/save-bar).

**Components.** From the details page: badge, banner, box, button, divider, grid, heading, icon, image, link, modal, money field (`s-money-field`, used on the detail page), number field, search field, section, select (`s-select`), stack, switch, table, text, text area (`s-text-area`), text field, thumbnail, unordered list, and the url field. The create page should show the ones the detail sample skips: text area, url field, and a field that appears only after another field changes (`FRM-06`).

**APIs.** Save Bar API and Modal API, as the details page lists. Use `ui-save-bar` and `shopify.saveBar`, which is what `detail-page` does. The catalogue note says `data-save-bar` hides the bar when Save is clicked even if the save then fails (`lib/polish/templates/detail-page-template.ts`). Shopify's settings example still shows `data-save-bar`; our kept behaviour is the programmatic bar, and `FRM-03` says never both. Toast API for the confirmation after create, matching the detail page's "show a toast in `onSave`".

**Regions.** Breadcrumb back to the index (`s-link` in `breadcrumb-actions`). No Duplicate, no Delete. No primary page button: the save bar is the save (`FRM-01`, `ACT-02` says actions do not sit at the bottom). Main column: sections with `heading` and `subheading`. No aside summary of a saved record, because nothing is saved yet. Footer help, one link.

**States.** Empty, untouched (save bar hidden). Dirty (save bar showing; navigation blocked, `FRM-02`). Validation errors after blur, and every error on a save attempt, focus on the first invalid field (`FRM-10`, `FRM-11`). Saving. Save failed: values kept, bar kept, critical banner with Retry (the detail page's save-error state). Created: toast that names the object, then the detail route. Worst case: long name, long description, a dependent section open. There is no load-error state, because there is no id to load.

**Rules.** `FRM-01` to `FRM-07`, `FRM-10` to `FRM-12`, `FRM-17`, `LAY-31` (this is a page, not a modal), `LAY-20`, `ERR-01` to `ERR-05`, `ERR-07`, `ERR-13`, `ACT-01`, `ACT-03`, `GRM-02`, `GRM-13`, `VOI-10`, `DES-10`, `DES-35`, `DES-36`. `FRM-15` only if a consent checkbox is in the sample. `FRM-13` only if the sample is an address; do not add an address block just to show the rule.

**Sample copy.**

| Role | Text |
| --- | --- |
| heading | Create price list |
| label | Price lists |
| heading | Price list details |
| label | Name |
| error | Enter a price list name |
| label | Description |
| label | Catalog page |
| error | Enter a full URL, like https://example.com/prices |
| heading | Pricing |
| body | Choose how this price list changes your standard prices |
| label | Adjustment |
| label | Percent off standard prices |
| error | Enter a percent from 0 to 100 |
| toast | Price list created |
| heading | Price list couldn’t be created |
| body | Check your connection and try again |
| button | Retry |

**Pitfalls.** A Save button in the page header fails `FRM-01`. Auto-save fails `FRM-04`. Showing the percent field before the merchant chooses "percent off" fails `FRM-06`. Copying Delete and Duplicate from `detail-page` onto create. Using both `data-save-bar` and `shopify.saveBar` (`FRM-03`). The save bar ignores values set from code until a real `input` or `change` event ([Save bar](https://shopify.dev/docs/api/app-home/latest/app-bridge-web-components/save-bar)); a form filled by a picker can look dirty, or not dirty, for that reason. For a Shopify resource such as a product, prefer the Intents API (`shopify.invoke` with `create`) and do not rebuild the product form ([Intents API](https://shopify.dev/docs/api/app-home/latest/apis/user-interface-and-interactions/intents-api)). This template is for the app's own resource.

### 3. Resource picker flow

Picking products, variants, or collections is how most merchandising apps get their input. Shopify's picker is an API, not a page we should redraw. `detail-page` has "Add customers" and the registry has `customer-picker` (`registry/extend-shopify/blocks/customer-picker/customer-picker.tsx`, README). That block is our drawing of a customer list. It is not `shopify.resourcePicker`.

**Source.** [Resource list](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/resource-list), recommended on the Details template. [Resource Picker API](https://shopify.dev/docs/api/app-home/latest/apis/user-interface-and-interactions/resource-picker-api).

**Components the resource list page lists.** Avatar, button, checkbox, clickable, clickable chip, grid, heading, link, popover, section, select, stack, text, text field. The example uses a text field with `icon="search"`, a popover for filters, and a checkbox for row selection.

**APIs.** `shopify.resourcePicker`. `type` is `'product'`, `'variant'`, or `'collection'`. `action` is `'add'` or `'select'` (default `'add'`). `multiple` is a boolean or a max count. `selectionIds` preselects the current set on edit. `filter.query` restricts results without showing the query. The call returns the selected resources, or `undefined` if the merchant cancels. The same page says app-owned resources (reviews, templates, subscription options) use the Picker API instead. That Picker API page was not opened. Unverified beyond the pointer. Intents also has a `pick` action ([Intents API](https://shopify.dev/docs/api/app-home/latest/apis/user-interface-and-interactions/intents-api)); use it when the merchant should pick through a native admin workflow, and `resourcePicker` when the app is attaching catalog items to its own record.

**Regions.** A section on the detail or create page, not a new route: heading, count in `accessory`, "Add products" in `secondary-actions`. Rows of the resource list. An empty state inside the section when nothing is selected. The picker itself is Shopify's overlay. Footer help stays on the parent page.

**States.** Nothing selected. Picker open. Returned selection merged into the list (save bar becomes dirty, because the parent form changed). Cancel (`undefined`): list unchanged, no toast. Empty catalog: the picker is Shopify's; our empty state is for our list, with copy that says nothing is selected yet, not that the shop has no products. Error after the picker returns (the app could not save the ids): banner on the section. Partial: some chosen products are already on the list; say how many were added and how many were already there. Saving is the parent form's save, not a second save. Worst case: hundreds of titles, long variant names, a numeric `multiple` cap hit.

**Rules.** `TAB-04` (a list, not a table, when the row is an identity and not a comparison), `EMP-01` to `EMP-04`, `ACT-09`, `WRD-01`, `WRD-09`, `FRM-01` (the pick dirties the parent form; it does not save by itself), `ERR-13`, `GRM-02`, `LAY-20`.

**Sample copy.**

| Role | Text |
| --- | --- |
| heading | Products |
| button | Add products |
| placeholder | Search products |
| empty state | Add the products this price list applies to |
| body | 2 products added. 1 was already on the list. |
| error | Products couldn’t be added. Try again. |
| label | 3 of 10 selected |

**Pitfalls.** Building a second product browser in `s-modal` duplicates the admin and fails `HOM-09`. Treating cancel (`undefined`) as an empty selection wipes the list. Calling the picker without `selectionIds` on edit makes merchants think nothing is selected. `multiple: false` still allows several variants of one product when `type` is `'product'` (the API page says so). A toast that says the products were saved, when only the form is dirty, lies about the save bar.

### 4. Bulk import

`list-page` already renders "Import price lists" and does nothing until the app passes `onImport` (`lib/polish/templates/list-page-template.ts`). The Index template's example has the same secondary action, "Import puzzles" ([Index](https://shopify.dev/docs/api/app-home/latest/patterns/templates/resource-index)). There is no import page in the patterns catalogue. The pieces that do exist are [Drop zone](https://shopify.dev/docs/api/app-home/latest/web-components/forms/drop-zone) (the page names CSV bulk imports as a use case) and [Progress](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/progress) (the page names imports).

**Components.** `s-page`, `s-drop-zone` (`label`, `accept`, `multiple`, `error`, `droprejected`), `s-progress` (`value`, `max`, `accessibilityLabel`; no `value` means indeterminate), `s-text` beside the bar because progress renders no label and no percentage, `s-banner`, `s-button`, `s-table` or a list for per-row errors, `s-spinner` only when the length is unknown ([Spinner](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/spinner)). Drop zone does not upload. The app uploads and moves `value`.

**APIs.** None of Modal, Save Bar, or Resource Picker are required. Navigation back to the index when the import finishes. Toast for a clean finish. A failed import stays on the page in a banner, not a toast (Built for Shopify 4.2.4). The bulk-operations GraphQL API was not opened. Unverified as the transport. The template's job is the page, not the job runner.

**Regions.** Breadcrumb to the index. A short section that says what the file must contain. The drop zone. A progress section once the file is accepted. A results section: created count, skipped count, and a table of row errors (row number, what is wrong, how to fix it). One primary action, "Start import", only after a file is accepted. No save bar: this is a job, not a settings form.

**States.** No file. File rejected (`droprejected` or `error` on the drop zone: wrong type). File accepted, not started. Importing, determinate (`value` and `max` as rows, not a fake percentage). Importing, indeterminate, until the first progress event. All rows imported. Partial: some rows imported, some failed, both counts visible, the failed rows listed. All rows failed. Worst case: thousands of error rows, paginated (`TAB-07`), long cell text.

**Rules.** `ACT-01`, `EMP-01` (no file yet is an empty state with the next step), `ERR-01`, `ERR-13`, `TAB-01`, `TAB-06`, `TAB-07`, `LAY-20`, `BFS-10` (one banner, not one per row), `GRM-02`, `WRD-07`, `DES-35`. `FRM-01` does not apply: there is nothing to discard.

**Sample copy.**

| Role | Text |
| --- | --- |
| heading | Import price lists |
| label | Price lists |
| body | Upload a CSV with a name, a currency, and a percent off for each list |
| label | Price list CSV |
| error | That file isn’t a CSV. Choose a .csv file. |
| label | Importing price lists |
| body | 40 of 200 price lists |
| heading | 160 price lists imported |
| body | 40 rows need a fix. Nothing was imported for those rows. |
| heading | Row 18 |
| error | Enter a percent from 0 to 100 |
| button | Start import |
| toast | 200 price lists imported |
| heading | Price lists couldn’t be imported |
| button | Try again |

**Pitfalls.** A progress bar with no `accessibilityLabel` (the progress page says assistive tech announces that name, and the component invents none). Putting one banner per failed row. Saying "imported successfully". Hiding the row errors after a toast. Using the save bar for a file. Leaving `onImport` as a dead button on the index, which is what `list-page` does until this page exists.

### 5. Report page

`HOM-03` and Built for Shopify 3.1.4 require the numbers on the home page, and a simplified report in the admin when the full report lives elsewhere. The metrics card's job is to link "to detailed analytics pages" ([Metrics card](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/metrics-card)). No report template is on the patterns index. This page is that destination, built from the metrics card plus the index table, not a chart library.

**Components.** From the metrics card: badge, clickable, divider, grid, heading, section, stack, text. From the index table, for the breakdown: the index component set (table, text field, choice list, popover, badge, empty state). `s-badge` with `tone` and `icon` for the trend, as the metrics example does (`arrow-up`, `arrow-down`). Date range: the details and settings component lists do not include a date field. A date field on this page is unverified against an App Home component page. Use a select for the range (7 days, 30 days, 90 days) until that page is checked.

**APIs.** Navigation API, because the metrics card and the index table both name it. No save bar.

**Regions.** Breadcrumb to Home. A metrics row (the same card as the home page, with the range in the section header). One breakdown table under it. Footer help. No second chart grid.

**States.** Loading. Data. Empty range (no price lists in the period): an empty state that names the period and offers a wider range, not "create your first price list" (`EMP` rules; `empty-state` already separates those cases). Error. Partial: the totals loaded and the breakdown failed, or one metric failed and the others did not. Worst case: long column headers, a rate of 0, a very large count, many rows.

**Rules.** `HOM-03`, `TAB-01`, `TAB-03`, `TAB-05`, `TAB-06`, `TAB-07`, `TAB-12`, `EMP-01` to `EMP-04`, `ERR-13`, `LAY-20`, `WRD-06`, `GRM-02`, `ACT-01`. `HOM-09` if a "full report" link leaves the admin: the simplified numbers stay on this page.

**Sample copy.**

| Role | Text |
| --- | --- |
| heading | Price list report |
| label | Home |
| label | Range |
| label | Last 30 days |
| heading | Price lists |
| body | 12 |
| label | 4% |
| heading | Customers on a list |
| body | 48 |
| heading | No price lists in the last 30 days |
| empty state | Try a longer range |
| button | Show the last 90 days |
| heading | Report couldn’t be loaded |
| button | Retry |

**Pitfalls.** Sending merchants to an external dashboard with no numbers in the admin fails 3.1.4. A badge used as a filter chip fails `TAB-12` (badges are system status). Colouring the number red and also badging it fails `TAB-03` (one severity signal). An empty report that says "create your first price list" is the wrong empty state for a filter on time.

### Weighed, and not a new template

**Pricing and plan page.** Do not add one. For new public apps, Shopify App Pricing is the default. Shopify hosts the plan page at `https://admin.shopify.com/store/:store_handle/charges/:app_handle/pricing_plans`. Plans are configured in the Partner Dashboard, not drawn in the app ([Shopify App Pricing](https://shopify.dev/docs/apps/launch/billing/shopify-app-pricing)). App Store requirement 1.2 says charges go through Shopify App Pricing or the Billing API, 1.2.3 says merchants can upgrade and downgrade without reinstalling or contacting support, and 4.2 keeps prices out of images and out of undesignated listing slots ([App Store requirements](https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements)). One-time charges still use the Billing API ([About billing](https://shopify.dev/docs/apps/launch/billing)). What the app still shows is current plan and a link to that hosted page. That is a banner on the home page (the homepage example already has an upgrade line) or a row on `settings-page`, not a grid of plans. A template that charges by itself will fail review.

**Multi-step wizard.** Do not add one. Onboarding is the setup guide, which we ship, capped at five steps (`ONB-01`, Built for Shopify 4.2.2). Forms guidance says one page per object and progressive disclosure, not a stepper ([Forms](https://shopify.dev/docs/apps/design/user-experience/forms), `FRM-06`, `FRM-08`). A wizard template would teach the layout those pages tell agents to avoid.

**Activity log.** Do not add one. It is an index: columns for when, who, and what happened, no create button, no bulk delete. Configure `list-page`. A separate template would fork the table for a difference that is only columns.

**Modal form.** Do not add one as a page template. Confirm modals are already on the list page (delete), the detail page (delete), and settings (reset and disconnect). `LAY-31` and the forms page say a large form is a new page, not a fixed-size modal. The Modal API does allow a focused form ([Modal API](https://shopify.dev/docs/api/app-home/latest/apis/user-interface-and-interactions/modal-api)). A short one, such as editing a note, can live inside `detail-page`. A template whose whole job is a modal form will be copied onto editors that should have been pages.

**Edit form.** Covered by `detail-page`, including text, select, number, money, and switch (`registry/extend-shopify/blocks/detail-page/detail-page-sections.tsx`). The create template above is the gap, plus text area and the url field.

## 3. POS templates to add

The targets index, opened at [Targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets) and checked again for [2026-10](https://shopify.dev/docs/api/pos-ui-extensions/2026-10/targets), lists app background, cart details, customer details, draft order details, home, order details, post-purchase, product details, and register details. It does not list a receipt target, a return target, or an exchange target.

A fetch of [PosBlock](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/posblock) and the 2026-10 URL of that page returned "Not supported in this version", so a search snippet that named `pos.receipt-header.block.render`, `pos.receipt-footer.block.render`, `pos.return.post.block.render`, and `pos.exchange.post.block.render` was not confirmed. Unverified. Do not build a template on those four names until a targets page lists them. Hardware stays out: camera, pin pad, print, printing, and scanner appear on the target pages below and are not part of either pick. Phase two already set hardware aside (`docs/specs/polish-phase-two.md`).

What we ship today (`lib/polish/templates/registered-templates.ts`):

| Template | Targets it ships | What the notes already map |
| --- | --- | --- |
| `pos-smart-grid-tile` | `pos.home.tile.render`, `pos.home.modal.render` | Home only |
| `pos-action-menu-item` | Customer menu item and modal | A table of the same pair for cart line item, draft order, order, product, post-purchase, and register (`lib/polish/templates/pos-action-menu-item-template.ts`) |
| `pos-detail-block` | `pos.customer-details.block.render` | Product, order, draft order, post-purchase, register (`lib/polish/templates/pos-detail-block-template.ts`) |
| `pos-form-modal` | `pos.home.modal.render` | A form |
| `pos-list-select` | `pos.home.modal.render` | Search, select, second screen |

The action and block tables tell an agent which target string to paste. They do not show the API that target actually writes with. The shipped action saves a customer metafield through the Direct API. A cart line and a return do not work that way.

### 1. Cart line item action

**Why this, and not another row in the existing table.** [Cart details](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/cart-details) says the line is read-only on the Cart Line Item API. Changes go through the Cart API. Copying `pos-action-menu-item` teaches a GraphQL metafield mutation, which cannot change the line.

**Targets.** Menu item `pos.cart.line-item-details.action.menu-item.render`: one `s-button`, click calls `shopify.action.presentModal()`. Modal `pos.cart.line-item-details.action.render`: 34 components, listed on that page (badge, banner, box, button, choice list, clickable, date field, date picker, date spinner, divider, email field, embed, empty state, heading, icon, image, link, modal, number field, pos list, page, pos block, scroll box, search field, section, spinner, stack, switch, tabs, text, text area, text field, time field, time picker). Root is `s-page`, content in `s-scroll-box`, matching the page's example and `POS-MOD-16`.

**APIs to use.** Cart Line Item API for the current line (the page names title, quantity, price, discounts, properties, and product metadata). Cart API to write: `shopify.cart.setLineItemDiscount(uuid, type, title, amount)` with `type` `'Percentage'` or `'FixedAmount'`, and `shopify.cart.addLineItemProperties(uuid, properties)` ([Cart API, 2026-10](https://shopify.dev/docs/api/pos-ui-extensions/2026-10/target-apis/contextual-apis/cart-api)). `FixedAmount` is per unit. Action API, Toast API, Connectivity API. Leave camera, pin pad, print, printing, product search, and scanner unused.

**States.** Menu item. Modal open with the line's title and price. Applying (`loading` on the button). Applied: toast that names the item and the change, then close. Failed: banner on the modal. Ineligible line: button disabled and the reason in text (the page's limitations say to show constraints that way). Offline. Worst case: a long product title and a long variant name.

**Rules.** `POS-TGT-01`, `POS-TGT-03`, `POS-TGT-12`, `POS-TGT-13`, `POS-MOD-10`, `POS-MOD-16`, `POS-MOD-17`, `POS-ACT-01`, `POS-ACT-04`, `POS-FDB-05`, `POS-FDB-06`, `POS-FDB-07`, `POS-FDB-22`, `POS-FDB-23`, `POS-OFF-03`, `POS-CPY-05`, `GRM-02`. The cart details best-practice line "10% discount applied to Blue Sweater (Large)" is the right shape. Do not copy a "successfully" sentence onto it. The banned word list is shared (`docs/specs/polish-phase-two.md`).

**Sample copy.**

| Role | Text |
| --- | --- |
| button | Discount this item |
| heading | Discount this item |
| body | Blue sweater, large |
| label | Percent off |
| button | Apply discount |
| toast | 10% discount applied to blue sweater, large |
| heading | Discount didn’t apply |
| error | Try again. The item is unchanged. |
| heading | You’re offline |
| empty state | This item can’t be discounted without a connection. |

### 2. Order return action

**Why this target, and not `pos.return.post`.** Refunds and exchanges are use cases on the documented order screen, not a separate target on the index. [Order details](https://shopify.dev/docs/api/pos-ui-extensions/2026-10/targets/order-details) lists reprints, refunds, and exchanges on `pos.order-details.action.menu-item.render` and `pos.order-details.action.render`. `pos-detail-block` already maps the order block. `pos-action-menu-item` maps the action pair and then saves a loyalty tier. A return is a different modal: choose lines, submit, and survive a partial failure. The order block should stay a retarget of `pos-detail-block`, not a third template.

**Targets and components.** Menu item: one `s-button`. Block, if a status line is wanted on the same screen: the 14 components on that page (badge, box, button, date picker, date spinner, heading, icon, image, modal, pos block, section, stack, text, time picker). No spinner, banner, or empty state on the block (`POS-TGT-01`, and the block note in `docs/specs/polish-phase-two.md`). Modal: the same 34 as the cart line modal, listed on the order details page. Example root is `s-page` plus `s-scroll-box`.

**APIs.** Order API is read-only and returns `id`, `name`, and `customerId` only. The same page says further reads and any change go through "external API calls or the Admin API through your app backend." [Order API](https://shopify.dev/docs/api/pos-ui-extensions/2026-10/target-apis/contextual-apis/order-api) lists the same three fields and the six order and post-purchase targets. The refund mutation itself was not opened. Unverified. Follow the customer template's shape: id from the context API, lines from `fetch("shopify:admin/api/graphql.json")` or the app backend (`POS-TGT-13`). Toast and Connectivity, as on the action template. Do not use the printing API to reprint the receipt; that is hardware, and the order page's "reprints" use case is out of this pick.

**States.** Menu item. Modal loading lines. Ready, with lines to choose. Nothing returnable: `s-empty-state`. Working. Returned: toast that names the order, then close. Failed: banner. Partial: some lines returned, some refused, both named, the modal stays open. Offline. Worst case: many lines, long product names.

**Rules.** The action template's set, plus `POS-FDB-22` for nothing returnable, `POS-LST` only if the line list uses `s-pos-list` (it should, once it can grow; `pos-list-select` is the pattern). `POS-TGT-14` if the default menu item is enough.

**Sample copy.**

| Role | Text |
| --- | --- |
| button | Return items |
| heading | Return items |
| body | Order #1001 |
| label | Blue sweater, large |
| button | Return selected items |
| toast | 2 items returned for order #1001 |
| heading | Some items weren’t returned |
| error | 1 item was returned. 1 item couldn’t be returned. Try that item again. |
| heading | Nothing to return |
| empty state | Every item on this order has already been returned. |
| heading | You’re offline |
| empty state | Items can’t be returned without a connection. |

The order details page's sample sentence "Order #1001 updated successfully" uses a banned word. Do not copy it.

### Not added

**Receipt block.** Left out. The targets index does not list `pos.receipt-header.block.render` or `pos.receipt-footer.block.render`. The PosBlock page did not load in this session. Printing a receipt is the Printing API, which is hardware, and phase two left hardware templates out. A content-only receipt block waits until a targets page names it.

**Product detail action.** Left out as a new template. `pos.product-details.action.menu-item.render` and `pos.product-details.action.render` are already a row in `pos-action-menu-item`, and the product block is a row in `pos-detail-block`. The product context gives `id` and `variantId` (`lib/polish/templates/pos-action-menu-item-template.ts`). That is the same shape as the customer action: an id, then a fetch. A second template would repeat it.

**Post-purchase action.** Left out for the same reason. `pos.purchase.post.action.menu-item.render` and `pos.purchase.post.action.render` are in the action table, and the block is in the block table. The table already says this screen has `shopify.order` and no `shopify.cart`. [Post-purchase](https://shopify.dev/docs/api/pos-ui-extensions/2026-10/targets/post-purchase) allows the same 14 block components. Sending a receipt from this screen would drag in the Printing API. Leave that out.

## 4. Seams for a new admin template

In this order. Gallery routes are already dynamic (`app/gallery/(chrome)/[template]/page.tsx` and `app/gallery/[template]/preview/page.tsx`); they do not need a new file. README's "To add a template" list (`README.md`) stops at the preview renderer and skips the tests and the admin fixtures.

1. Block source in `registry/extend-shopify/blocks/<name>/`, with the page, its states, and a test next to the block. Follow `registry/extend-shopify/blocks/settings-page/`.
2. A `registry:block` item in `registry.json`. The list page item is the pattern (name, files, `target`, `registryDependencies`).
3. `pnpm registry:build`, which is `shadcn build` (`package.json`). It writes `public/r/<name>.json`. Commit that file. `lib/polish/built-registry.ts` imports it.
4. Catalogue entry `lib/polish/templates/<name>-template.ts`: `whenToUse`, notes, `sampleCopy` with a role from `SAMPLE_COPY_ROLES` in `lib/polish/templates/catalogue.ts`, `ruleIds`, `keptExceptions`, `registryDependencies`, `galleryPath`, `codeSource`.
5. Import and append it in `lib/polish/templates/registered-templates.ts`. Admin entries stay in front of the POS entries.
6. Import the built JSON and add it to `CODE_ITEMS` in `lib/polish/built-registry.ts`.
7. Sample data `app/gallery/_templates/<name>-sample-data.ts` and `app/gallery/_templates/<name>-sample-data.test.ts`.
8. Renderer `app/gallery/_templates/<name>-preview.tsx`.
9. States in `PREVIEW_DEFINITIONS` in `app/gallery/_templates/preview-definitions.ts`.
10. Register the renderer in `app/gallery/_templates/preview-renderers.tsx`.
11. Assert the new states in `app/gallery/_templates/preview-definitions.test.ts`.
12. `lib/polish/templates/template-checks.test.ts` already loops `REGISTERED_TEMPLATES`. It needs no new case unless a kept exception is wrong. `lib/polish/fill-table/fill-table.test.ts` asserts the full name list in the unknown-template error. Update that string. Do not give the new template a `fillTable` config unless it is an index.
13. End-to-end: `tests/e2e/gallery-<name>.spec.ts`, modelled on `tests/e2e/gallery-settings-page.spec.ts`. `tests/e2e/gallery-page-background.spec.ts` and `tests/e2e/gallery-narrow-viewport.spec.ts` read `PREVIEW_DEFINITIONS` and pick the new page up on their own. `tests/e2e/site-navigation.spec.ts` only if the nav label is new.
14. Admin pin fixtures. Add the name to `ADMIN_TEMPLATES` in `tests/mcp/admin-answer-cases.ts`. Add the name to the `get_template` install loop in `tests/mcp/mcp-endpoint.test.ts`. Run `UPDATE_ADMIN_FIXTURES=1 pnpm test:mcp` and commit the new `tests/fixtures/admin-answers/get-template-<name>.txt` and the rewritten `tests/fixtures/admin-answers/list-templates.txt`. `tests/mcp/admin-answers.test.ts` compares those files byte for byte. `list_templates` changes as soon as the catalogue does, so the old `list-templates.txt` fails until it is rewritten.

POS templates are a different checklist (extension folder, locale file, `pos` field on the catalogue entry, `pos-template-checks.test.ts`). This list is the admin one.
