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
import { SearchBox, SelectFilter, SortMenu } from "./filter-controls";
import { countByStatus, type ListPageVariantProps } from "./price-list-query";
import {
  CURRENCIES,
  STATUSES,
  STATUS_LABELS,
  type PriceListStatus,
} from "./sample-data";
import { useWcEvent } from "./use-wc";

const STATUS_OPTIONS = STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));
const CURRENCY_OPTIONS = CURRENCIES.map((currency) => ({
  value: currency,
  label: currency,
}));

function isStatus(value: string): value is PriceListStatus {
  return STATUSES.some((status) => status === value);
}

function SummaryTile({
  label,
  value,
  isLoading,
}: {
  label: string;
  value: number;
  isLoading: boolean;
}) {
  return (
    <s-box padding="base" background="subdued" borderRadius="base">
      <s-stack gap="small-300">
        <s-text color="subdued">{label}</s-text>
        {/* Fixed height so the tile does not change size when the figure arrives. */}
        <div className="flex h-7 items-center">
          {isLoading ? (
            <s-spinner size="base" accessibilityLabel={`Loading ${label.toLowerCase()}`} />
          ) : (
            <s-heading>{formatCount(value)}</s-heading>
          )}
        </div>
      </s-stack>
    </s-box>
  );
}

function SummaryRow({
  total,
  counts,
  isLoading,
}: {
  total: number;
  counts: Record<PriceListStatus, number>;
  isLoading: boolean;
}) {
  return (
    <s-section accessibilityLabel="Price list summary">
      <s-grid gridTemplateColumns="repeat(4, 1fr)" gap="base">
        <SummaryTile label="All price lists" value={total} isLoading={isLoading} />
        <SummaryTile label="Active" value={counts.active} isLoading={isLoading} />
        <SummaryTile label="Draft" value={counts.draft} isLoading={isLoading} />
        <SummaryTile label="Scheduled" value={counts.scheduled} isLoading={isLoading} />
      </s-grid>
    </s-section>
  );
}

export function VariantC({ state, rows, list }: ListPageVariantProps) {
  const { query, page, pageCount, pageRows, matchingRows, updateQuery, goToPage, clearFilters } =
    list;
  const tableRef = useRef<HTMLElementTagNameMap["s-table"]>(null);
  useWcEvent(tableRef, "nextpage", () => goToPage(page + 1));
  useWcEvent(tableRef, "previouspage", () => goToPage(page - 1));

  const isLoading = state === "loading";
  const isNothingYet = !isLoading && rows.length === 0;
  const hasNoMatches = !isLoading && rows.length > 0 && matchingRows.length === 0;

  const filters = (
    <s-grid
      slot={hasNoMatches ? undefined : "filters"}
      gap="small-200"
      gridTemplateColumns="1fr 10rem 10rem auto"
    >
      <SearchBox value={query.search} onChange={(search) => updateQuery({ search })} />
      <SelectFilter
        label="Status"
        anyLabel="Any status"
        options={STATUS_OPTIONS}
        value={query.statuses[0] ?? ""}
        onChange={(value) => updateQuery({ statuses: isStatus(value) ? [value] : [] })}
      />
      <SelectFilter
        label="Currency"
        anyLabel="Any currency"
        options={CURRENCY_OPTIONS}
        value={query.currencies[0] ?? ""}
        onChange={(value) => updateQuery({ currencies: value ? [value] : [] })}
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

      {!isNothingYet && (
        <SummaryRow total={rows.length} counts={countByStatus(rows)} isLoading={isLoading} />
      )}

      <s-section padding="none" accessibilityLabel="Price lists">
        {isNothingYet && <EmptyNothingYet />}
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
              </s-table-header-row>
              <s-table-body>
                {isLoading && <LoadingRows />}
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
