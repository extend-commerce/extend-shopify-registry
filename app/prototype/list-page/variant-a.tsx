import { useEffect, useRef, useState } from "react";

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
import {
  type ListPageVariantProps,
  type PriceListQuery,
} from "./price-list-query";
import {
  CURRENCIES,
  STATUSES,
  STATUS_LABELS,
  type PriceListStatus,
} from "./sample-data";
import { useWcEvent, useWcProperty } from "./use-wc";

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

function Checkbox({
  id,
  label,
  checked,
  isIndeterminate = false,
  onToggle,
}: {
  id?: string;
  label: string;
  checked: boolean;
  isIndeterminate?: boolean;
  onToggle: () => void;
}) {
  const ref = useRef<HTMLElementTagNameMap["s-checkbox"]>(null);
  useWcEvent(ref, "change", onToggle);
  useWcProperty(ref, "s-checkbox", "checked", checked);
  useWcProperty(ref, "s-checkbox", "indeterminate", isIndeterminate);
  return <s-checkbox ref={ref} id={id} accessibilityLabel={label} />;
}

function RemovableChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  const ref = useRef<HTMLElementTagNameMap["s-clickable-chip"]>(null);
  useWcEvent(ref, "remove", onRemove);
  return (
    <s-clickable-chip ref={ref} removable accessibilityLabel={`Remove filter ${label}`}>
      {label}
    </s-clickable-chip>
  );
}

function FilterChips({
  query,
  onChange,
  onClear,
}: {
  query: PriceListQuery;
  onChange: (change: Partial<PriceListQuery>) => void;
  onClear: () => void;
}) {
  const hasChips = query.statuses.length > 0 || query.currencies.length > 0;
  if (!hasChips) return null;
  return (
    <s-stack direction="inline" gap="small-200" alignItems="center">
      {query.statuses.length > 0 && (
        <RemovableChip
          label={`Status: ${query.statuses.map((status) => STATUS_LABELS[status]).join(", ")}`}
          onRemove={() => onChange({ statuses: [] })}
        />
      )}
      {query.currencies.length > 0 && (
        <RemovableChip
          label={`Currency: ${query.currencies.join(", ")}`}
          onRemove={() => onChange({ currencies: [] })}
        />
      )}
      <s-button variant="tertiary" onClick={onClear}>
        Clear all
      </s-button>
    </s-stack>
  );
}

function BulkBar({ selectedCount, pageSize }: { selectedCount: number; pageSize: number }) {
  return (
    <s-stack
      slot="filters"
      direction="inline"
      gap="base"
      alignItems="center"
      justifyContent="space-between"
    >
      <s-text type="strong">
        {selectedCount} of {pageSize} selected
      </s-text>
      <s-stack direction="inline" gap="small-200">
        <s-button variant="secondary">Activate</s-button>
        <s-button variant="secondary">Set as draft</s-button>
        <s-button variant="secondary" tone="critical">
          Delete
        </s-button>
      </s-stack>
    </s-stack>
  );
}

export function VariantA({ state, rows, list }: ListPageVariantProps) {
  const { query, page, pageCount, pageRows, matchingRows, updateQuery, goToPage, clearFilters } =
    list;
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const tableRef = useRef<HTMLElementTagNameMap["s-table"]>(null);
  useWcEvent(tableRef, "nextpage", () => goToPage(page + 1));
  useWcEvent(tableRef, "previouspage", () => goToPage(page - 1));

  // A new search, filter, sort or page clears the selection, as the admin does.
  useEffect(() => {
    setSelectedIds([]);
  }, [query]);

  const isLoading = state === "loading";
  const isNothingYet = !isLoading && rows.length === 0;
  const hasNoMatches = !isLoading && rows.length > 0 && matchingRows.length === 0;
  const areAllSelected = pageRows.length > 0 && selectedIds.length === pageRows.length;

  function toggleRow(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((selectedId) => selectedId !== id) : [...current, id],
    );
  }

  const filters = (
    <s-stack slot={hasNoMatches ? undefined : "filters"} direction="block" gap="small-200">
      <s-grid gap="small-200" gridTemplateColumns="1fr auto auto auto">
        <SearchBox value={query.search} onChange={(search) => updateQuery({ search })} />
        <ChoiceFilter
          id="status-filter"
          label="Status"
          options={STATUS_OPTIONS}
          values={query.statuses}
          onChange={(values) => updateQuery({ statuses: values.filter(isStatus) })}
        />
        <ChoiceFilter
          id="currency-filter"
          label="Currency"
          options={CURRENCY_OPTIONS}
          values={query.currencies}
          onChange={(values) => updateQuery({ currencies: values })}
        />
        <SortMenu sort={query.sort} onChange={(sort) => updateQuery({ sort })} />
      </s-grid>
      <FilterChips query={query} onChange={updateQuery} onClear={clearFilters} />
    </s-stack>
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
              {selectedIds.length > 0 ? (
                <BulkBar selectedCount={selectedIds.length} pageSize={pageRows.length} />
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
                      onToggle={() =>
                        setSelectedIds(areAllSelected ? [] : pageRows.map((row) => row.id))
                      }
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
                {isLoading && <LoadingRows />}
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
