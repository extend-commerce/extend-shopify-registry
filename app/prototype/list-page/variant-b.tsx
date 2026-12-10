import { useRef } from "react";

import {
  EmptyNoMatches,
  EmptyNothingYet,
  LoadingOverlay,
  LoadingRows,
  PriceListName,
  ResultCount,
  StatusBadge,
  formatCount,
  formatDate,
} from "./cells";
import { ChoiceFilter, SearchBox, SortMenu } from "./filter-controls";
import { type ListPageVariantProps } from "./price-list-query";
import {
  CURRENCIES,
  STATUSES,
  STATUS_LABELS,
  type PriceListStatus,
} from "./sample-data";
import { useWcEvent } from "./use-wc";

const CURRENCY_OPTIONS = CURRENCIES.map((currency) => ({
  value: currency,
  label: currency,
}));

type View = { key: "all" | PriceListStatus; label: string };

const VIEWS: View[] = [
  { key: "all", label: "All" },
  ...STATUSES.map((status): View => ({ key: status, label: STATUS_LABELS[status] })),
];

// Shopify has no tabs component, so views are s-clickable buttons that follow the admin's index view pattern.
function ViewTabs({
  selectedKey,
  onSelect,
}: {
  selectedKey: View["key"];
  onSelect: (key: View["key"]) => void;
}) {
  return (
    <div role="group" aria-label="Views" className="flex gap-1 px-2 pt-2 pb-1">
      {VIEWS.map((view) => {
        const isSelected = view.key === selectedKey;
        return (
          <div key={view.key}>
            <s-clickable
              aria-pressed={isSelected}
              accessibilityLabel={view.label}
              padding="small-200 small"
              borderRadius="base"
              background={isSelected ? "strong" : "transparent"}
              onClick={() => onSelect(view.key)}
            >
              <s-text type={isSelected ? "strong" : undefined}>{view.label}</s-text>
            </s-clickable>
          </div>
        );
      })}
    </div>
  );
}

function RowMenu({ id, name }: { id: string; name: string }) {
  const menuId = `${id}-menu`;
  return (
    <>
      <s-button
        variant="tertiary"
        icon="menu-horizontal"
        accessibilityLabel={`More actions for ${name}`}
        commandFor={menuId}
      />
      <s-menu id={menuId} accessibilityLabel={`Actions for ${name}`}>
        <s-button icon="edit" variant="tertiary">
          Edit
        </s-button>
        <s-button icon="duplicate" variant="tertiary">
          Duplicate
        </s-button>
        <s-button icon="delete" variant="tertiary" tone="critical">
          Delete
        </s-button>
      </s-menu>
    </>
  );
}

export function VariantB({ state, rows, list }: ListPageVariantProps) {
  const { query, page, pageCount, pageRows, matchingRows, updateQuery, goToPage, clearFilters } =
    list;
  const tableRef = useRef<HTMLElementTagNameMap["s-table"]>(null);
  useWcEvent(tableRef, "nextpage", () => goToPage(page + 1));
  useWcEvent(tableRef, "previouspage", () => goToPage(page - 1));

  const isLoading = state === "loading";
  const isNothingYet = !isLoading && rows.length === 0;
  const hasNoMatches = !isLoading && rows.length > 0 && matchingRows.length === 0;
  const selectedViewKey = query.statuses.length === 1 ? query.statuses[0] : "all";

  const filters = (
    <s-grid
      slot={hasNoMatches ? undefined : "filters"}
      gap="small-200"
      gridTemplateColumns="1fr auto auto"
    >
      <SearchBox value={query.search} onChange={(search) => updateQuery({ search })} />
      <ChoiceFilter
        id="currency-filter"
        label="Currency"
        buttonLabel={
          query.currencies.length > 0 ? `Currency: ${query.currencies.join(", ")}` : "Currency"
        }
        options={CURRENCY_OPTIONS}
        values={query.currencies}
        onChange={(values) => updateQuery({ currencies: values })}
      />
      <SortMenu sort={query.sort} onChange={(sort) => updateQuery({ sort })} />
    </s-grid>
  );

  return (
    <s-page heading="Price lists" inlineSize="large">
      <s-button slot="primary-action" variant="primary">
        Create price list
      </s-button>
      {!isNothingYet && (
        <s-button slot="secondary-actions" variant="secondary">
          Export
        </s-button>
      )}
      <s-button slot="secondary-actions" variant="secondary">
        Import
      </s-button>

      <s-section padding="none" accessibilityLabel="Price lists">
        {isNothingYet && <EmptyNothingYet />}
        {!isNothingYet && (
          <ViewTabs
            selectedKey={selectedViewKey}
            onSelect={(key) => updateQuery({ statuses: key === "all" ? [] : [key] })}
          />
        )}
        {hasNoMatches && (
          <>
            <s-box padding="small-200">{filters}</s-box>
            <EmptyNoMatches
              isSearchOnly={!query.statuses.length && !query.currencies.length}
              onClear={clearFilters}
            />
          </>
        )}
        {!isNothingYet && !hasNoMatches && (
          <div className="relative">
            {isLoading && <LoadingOverlay />}
            <s-table
              ref={tableRef}
              paginate={pageCount > 1}
              loading={isLoading}
              hasPreviousPage={page > 1}
              hasNextPage={page < pageCount}
            >
              {filters}
              <s-table-header-row>
                <s-table-header listSlot="primary">Name</s-table-header>
                <s-table-header listSlot="secondary">Status</s-table-header>
                <s-table-header format="numeric" listSlot="labeled">
                  Customers
                </s-table-header>
                <s-table-header listSlot="labeled">Currency</s-table-header>
                <s-table-header listSlot="labeled">Last updated</s-table-header>
                <s-table-header>
                  <span className="sr-only">Actions</span>
                </s-table-header>
              </s-table-header-row>
              <s-table-body>
                {isLoading && <LoadingRows columnCount={6} />}
                {pageRows.map((row) => (
                  <s-table-row key={row.id}>
                    <s-table-cell>
                      <PriceListName priceList={row} />
                    </s-table-cell>
                    <s-table-cell>
                      <StatusBadge status={row.status} />
                    </s-table-cell>
                    <s-table-cell>{formatCount(row.customers)}</s-table-cell>
                    <s-table-cell>{row.currency ?? "Not set"}</s-table-cell>
                    <s-table-cell>{formatDate(row.updatedAt)}</s-table-cell>
                    <s-table-cell>
                      <RowMenu id={row.id} name={row.name} />
                    </s-table-cell>
                  </s-table-row>
                ))}
              </s-table-body>
            </s-table>
            {!isLoading && <ResultCount total={matchingRows.length} page={page} />}
          </div>
        )}
      </s-section>
    </s-page>
  );
}
