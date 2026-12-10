# Tables rules

Rules for tables, lists, badges, filters and bulk actions.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## WRD-26

- Check: review
- Rule: Changing the search, a filter or the sort resets the page to the first one and clears the selection.
- Reason: Drawn from Shopify's own examples in its App Home documentation. The live admin was not checked.
- Source: [Migrate IndexFilters](https://shopify.dev/docs/apps/build/app-home/migrate-from-polaris-react/index-filters)

## TAB-01

- Check: review
- Rule: Use `s-table` for simple summaries and the index table pattern for lots of data. Start index pages from the index template.
- Reason: Shopify's layout guidelines say so. Read the source for the original wording.
- Source: [Layout guidelines](https://shopify.dev/docs/apps/design/layout), [Resource index template](https://shopify.dev/docs/api/app-home/latest/patterns/templates/resource-index), [Index table composition](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table)

## TAB-02

- Check: review
- Rule: Set the index page width to `large`. Name the index route with a plural noun.
- Reason: Shopify's layout guidelines say so. Read the source for the original wording.
- Source: [Layout guidelines](https://shopify.dev/docs/apps/design/layout), [Resource index template](https://shopify.dev/docs/api/app-home/latest/patterns/templates/resource-index)

## TAB-03

- Check: review
- Rule: Give each row at most one severity signal (one badge with tone and icon). Do not repeat status as coloured text, a second icon or a second badge.
- Reason: Shopify's layout guidelines say so. Read the source for the original wording.
- Source: [Layout guidelines](https://shopify.dev/docs/apps/design/layout)

## TAB-04

- Check: review
- Rule: Use tables for structured, comparable records. Use a simpler list when there is nothing to compare.
- Reason: Shopify's table component documentation says so. Read the source for the original wording.
- Source: [Table component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table)

## TAB-05

- Check: review
- Rule: Keep columns few. Reveal extra data on demand instead of adding columns.
- Reason: Shopify's table component documentation says so. Read the source for the original wording.
- Source: [Table component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table)

## TAB-06

- Check: review
- Rule: Write short, descriptive column headers. Headers must still make sense as stacked key-value pairs on mobile.
- Reason: Shopify's table component documentation says so. Read the source for the original wording.
- Source: [Table component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table)

## TAB-07

- Check: review
- Rule: Paginate beyond about 50 to 100 rows, or add search and filters.
- Reason: Shopify's table component documentation says so. Read the source for the original wording.
- Source: [Table component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table), [Index table composition](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table)

## TAB-08

- Check: review
- Rule: Provide bulk selection with checkboxes. While rows are selected, show the count and bulk actions in the `filters` slot.
- Reason: Shopify's index table composition say so. Read the source for the original wording.
- Source: [Index table composition](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table)

## TAB-09

- Check: review
- Rule: Confirm destructive bulk actions in a modal and show a toast when a bulk action finishes.
- Reason: Shopify's index table composition say so. Read the source for the original wording.
- Source: [Index table composition](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table)

## TAB-10

- Check: review
- Rule: Rows that open a detail page use `href` on the row, and the click target is the row's primary action only.
- Reason: Shopify's index table composition say so. Read the source for the original wording.
- Source: [Index table composition](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table), [Table component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table)

## TAB-11

- Check: review
- Rule: Show an empty state inside the table body when a query returns nothing.
- Reason: Shopify's empty state component documentation says so. Read the source for the original wording.
- Source: [Empty state component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/empty-state), [Resource index template](https://shopify.dev/docs/api/app-home/latest/patterns/templates/resource-index)

## TAB-12

- Check: review
- Rule: Badges are for system status only: 1 to 2 words, past tense (Refunded), same tone for the same status everywhere. Never for merchant tags or removable items.
- Reason: Shopify's badge component documentation says so. Read the source for the original wording.
- Source: [Badge component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/badge)

## TAB-13

- Check: review
- Rule: Put the badge in its own column in tables and near the title in lists. Use `base` size in tables and lists.
- Reason: Shopify's badge component documentation says so. Read the source for the original wording.
- Source: [Badge component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/badge)

## TAB-14

- Check: review
- Rule: The table has no built-in sorting, search or sticky header. Build them yourself where merchants need them.
- Reason: Shopify's table component documentation says so. Read the source for the original wording.
- Source: [Table component documentation](https://shopify.dev/docs/api/app-home/latest/web-components/layout-and-structure/table)
