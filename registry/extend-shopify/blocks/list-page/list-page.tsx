"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { useWcEvent } from "@/registry/extend-shopify/hooks/use-wc";

import {
  EmptyNoMatches,
  EmptyNothingYet,
  LoadingOverlay,
  LoadingRows,
  PriceListName,
  StatusBadge,
} from "./list-page-cells";
import { BulkBar, Checkbox, ChoiceFilter, FilterChips, SearchBox, SortMenu } from "./list-page-controls";
import {
  STATUSES,
  STATUS_LABELS,
  formatCount,
  formatCurrency,
  formatDate,
  isStatus,
  type PriceList,
} from "./price-list";
import { hasActiveFilters, getCurrencyOptions, type PriceListQuery } from "./price-list-query";
import { usePriceListQuery } from "./use-price-list-query";

const COLUMN_COUNT = 5;
const STATUS_OPTIONS = STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] }));

export type BulkAction = "activate" | "set-as-draft" | "delete";

export type ViewControls = {
  query: PriceListQuery;
  replaceQuery: (query: PriceListQuery) => void;
};

export type ListPageProps = {
  priceLists: PriceList[];
  isLoading?: boolean;
  initialQuery?: PriceListQuery;
  learnMoreHref?: string;
  onBulkAction?: (action: BulkAction, ids: string[]) => void;
  /** Optional saved views. Pass the controls from the list-page-saved-views block. */
  renderViewControls?: (controls: ViewControls) => ReactNode;
};

export function ListPage({
  priceLists,
  isLoading = false,
  initialQuery,
  learnMoreHref,
  onBulkAction,
  renderViewControls,
}: ListPageProps) {
  const list = usePriceListQuery(priceLists, initialQuery);
  const { query, page, pageCount, pageRows, matchingRows, updateQuery, replaceQuery, goToPage, clearAll } = list;
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const tableRef = useRef<HTMLElementTagNameMap["s-table"]>(null);
  useWcEvent(tableRef, "nextpage", () => goToPage(page + 1));
  useWcEvent(tableRef, "previouspage", () => goToPage(page - 1));

  // A new search, filter, sort or page clears the selection, as the admin does (WRD-26).
  useEffect(() => {
    setSelectedIds([]);
  }, [query]);

  const isNothingYet = !isLoading && priceLists.length === 0;
  const areAllSelected = pageRows.length > 0 && selectedIds.length === pageRows.length;

  function toggleRow(id: string): void {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((selectedId) => selectedId !== id) : [...current, id],
    );
  }

  function runBulkAction(action: BulkAction): void {
    onBulkAction?.(action, selectedIds);
    setSelectedIds([]);
  }

  const currencyOptions = getCurrencyOptions(priceLists).map((currency) => ({ value: currency, label: currency }));

  const filters = (
    <s-stack slot="filters" direction="block" gap="small-200">
      {renderViewControls?.({ query, replaceQuery })}
      <s-grid gap="small-200" gridTemplateColumns={currencyOptions.length > 0 ? "1fr auto auto auto" : "1fr auto auto"}>
        <SearchBox value={query.search} onChange={(search) => updateQuery({ search })} />
        <ChoiceFilter
          id="status-filter"
          label="Status"
          options={STATUS_OPTIONS}
          values={query.statuses}
          onChange={(values) => updateQuery({ statuses: values.filter(isStatus) })}
        />
        {currencyOptions.length > 0 && (
          <ChoiceFilter
            id="currency-filter"
            label="Currency"
            options={currencyOptions}
            values={query.currencies}
            onChange={(currencies) => updateQuery({ currencies })}
          />
        )}
        <SortMenu sort={query.sort} onChange={(sort) => updateQuery({ sort })} />
      </s-grid>
      <FilterChips query={query} onChange={updateQuery} onClearAll={clearAll} />
    </s-stack>
  );

  return (
    <s-page heading="Price lists" inlineSize="large">
      <s-button slot="primary-action" variant="primary">
        Create price list
      </s-button>
      {!isNothingYet && (
        <s-button slot="secondary-actions" variant="secondary">
          Export price lists
        </s-button>
      )}
      <s-button slot="secondary-actions" variant="secondary">
        Import price lists
      </s-button>

      <s-section padding={isNothingYet ? "base" : "none"} accessibilityLabel="Price lists">
        {isNothingYet ? (
          <EmptyNothingYet learnMoreHref={learnMoreHref} />
        ) : (
          <div className="relative">
            {isLoading && <LoadingOverlay />}
            <s-table
              ref={tableRef}
              paginate={pageCount > 1}
              loading={isLoading}
              hasPreviousPage={page > 1}
              hasNextPage={page < pageCount}
            >
              {selectedIds.length > 0 ? (
                <BulkBar
                  selectedCount={selectedIds.length}
                  pageSize={pageRows.length}
                  onActivate={() => runBulkAction("activate")}
                  onSetAsDraft={() => runBulkAction("set-as-draft")}
                  onDelete={() => runBulkAction("delete")}
                />
              ) : (
                filters
              )}
              <s-table-header-row>
                <s-table-header listSlot="primary">
                  <s-stack direction="inline" gap="small" alignItems="center">
                    <Checkbox
                      label="Select all price lists on this page"
                      checked={areAllSelected}
                      isIndeterminate={selectedIds.length > 0 && !areAllSelected}
                      onToggle={() => setSelectedIds(areAllSelected ? [] : pageRows.map((row) => row.id))}
                    />
                    <s-text>Name</s-text>
                  </s-stack>
                </s-table-header>
                <s-table-header listSlot="secondary">Status</s-table-header>
                <s-table-header format="numeric" listSlot="labeled">
                  Customers
                </s-table-header>
                <s-table-header listSlot="labeled">Currency</s-table-header>
                <s-table-header listSlot="labeled">Last updated</s-table-header>
              </s-table-header-row>
              <s-table-body>
                {isLoading && <LoadingRows columnCount={COLUMN_COUNT} />}
                {!isLoading && matchingRows.length === 0 && (
                  <EmptyNoMatches isSearchOnly={!hasActiveFilters(query)} onClearAll={clearAll} />
                )}
                {pageRows.map((row) => (
                  <s-table-row key={row.id} clickDelegate={`${row.id}-checkbox`}>
                    <s-table-cell>
                      <s-stack direction="inline" gap="small" alignItems="center">
                        <Checkbox
                          id={`${row.id}-checkbox`}
                          label={`Select ${row.name}`}
                          checked={selectedIds.includes(row.id)}
                          onToggle={() => toggleRow(row.id)}
                        />
                        <PriceListName priceList={row} />
                      </s-stack>
                    </s-table-cell>
                    <s-table-cell>
                      <StatusBadge status={row.status} />
                    </s-table-cell>
                    <s-table-cell>{formatCount(row.customers)}</s-table-cell>
                    <s-table-cell>{formatCurrency(row.currency)}</s-table-cell>
                    <s-table-cell>{formatDate(row.updatedAt)}</s-table-cell>
                  </s-table-row>
                ))}
              </s-table-body>
            </s-table>
          </div>
        )}
      </s-section>
    </s-page>
  );
}
