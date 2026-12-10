# How Shopify words loading, search, filters, empty results and pagination

Researched 2026-12-10 for ticket #13, from Shopify's App Home and app design docs only. No store or admin was opened. These are copy rule candidates, not approved rules. Source tags are listed at the bottom.

## Loading

- Name what loads in the screen reader label. `Loading orders`. [Spinner]
- Pair a section spinner with visible text. `Loading products`. [Spinner]
- Inline saves use a present participle. `Saving`. [Spinner]
- A loading button names the work. `Saving product`, `Updating 247 variants`. [Button]
- Show a spinner only for waits over 500 ms. [Spinner]
- A failed load says what failed and offers a retry. `Products couldn't be loaded.` plus `Retry`. [Index filters]
- Success toasts are past tense, with a count for many. `2 puzzles deleted`, `Customer archived`, `View saved`. [Index table, Resource list, Index filters]
- Error toasts say what couldn't happen. `Products couldn't be archived`. [Index table migration]

## Search

- The label names what is searched, and can be visually hidden. `Search puzzles`. [Index table]
- A placeholder repeats the scope. `Searching all puzzles`. Other docs use `Search products`, `Search items`, `Filter customers`. [Index table, Search field, Resource list]
- The docs disagree on verb form. Pick one, such as `Search {plural noun}`.
- No trailing ellipsis in placeholders. `Search files`, not `Start typing to search for files…`. [Grammar]
- A lone search field can be labeled `Search`. [Filters]
- The search field example error is `No results found`. The empty state doc prefers a full empty state. [Search field, Empty state]

## Filters

- Chips read `Label: value`. `Status: draft`, `Search: {query}`. Keep labels to 1 to 3 words. [Filters, Chip]
- Remove buttons say what they remove. `Remove status filter`. [Chip, Filters]
- `Clear all` follows the chips. A single filter popover uses `Clear`. [Filters, Resource list]
- The filter button says `Filter and sort`, then shows a count. `Filters (1)`. [Index filters]
- The no-filter option starts with "Any". `Any status`. [Index filters]
- Sort labels are `Sort by`, `Order by`. Options: `Recently updated`, `Title, A–Z`. An icon-only sort button is labeled `Sort`. [Index filters, Index table]
- Saved views: `Save as view`, `View name`, `Save view`, `All products`, `Custom`. Error: `Enter a view name`. [Index filters]
- Menu options are short nouns, not `Filter product type`. [Grammar]
- Show a result count. `Showing 2 customers`, `12 products`. [Resource list, Index filters]
- Selection counts: `2 of 3 selected`, `3 selected on this page`. [Index table, Index table migration]
- Row checkboxes name the row. `Select Mountain View`, `Select all puzzles`. [Index table]

## Empty results

- Write two states. Empty: `No customers yet`. Filtered: `No customers match those filters`. [Empty state]
- The heading names the cause. `No products` alone is called too vague. [Empty state]
- The subheading says what is missing or what to do. `Try changing the filters or the search term.` [Empty state]
- First-use headings invite action. `Add your first product`, `Start creating puzzles`. [Empty state, Resource index]
- One primary button, verb plus noun. `Create puzzle`. [Resource index]
- A filtered state offers a way to change the filter, not a create button. [Empty state]

## Pagination

- The table renders previous and next buttons only. Docs show no wording for them or their screen reader labels. [Table, Index table]
- The table has no page or item count. Add your own text outside it. Docs give no wording. Closest: `Showing 2 customers`. [Index table, Resource list]
- Changing search, filter or sort resets the page and clears the selection. [Index filters]

## Conflicts and gaps

- Docs examples break Shopify's own grammar rule. They use three periods (`Loading products...`, `Search products...`). The rule says avoid ellipses, and never use three periods. Candidate: follow the rule and drop the dots. [Grammar vs Spinner, Text field]
- Examples come from sample apps, not Shopify's own admin screens. Live admin wording is unverified.
- Polaris content pages on polaris.shopify.com now redirect to shopify.dev. No content rules were found there.
- No wording found for: table loading text, pagination buttons, filter popover headings, or "no results" outside a table.

## Sources

Base: `https://shopify.dev/docs/api/app-home/latest/`. Index table, Resource list: `patterns/compositions/`. Resource index: `patterns/templates/resource-index`. Table, Spinner, Empty state, Search field, Chip, Button: matching pages under `web-components/`.

Filters, Index filters, Index table migration: `https://shopify.dev/docs/apps/build/app-home/migrate-from-polaris-react/` (`filters`, `index-filters`, `index-table`). Grammar: `https://shopify.dev/docs/apps/design/content/grammar-and-mechanics`.
