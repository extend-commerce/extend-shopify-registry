"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { useElementId, useWcEvent } from "@/registry/extend-shopify/hooks/use-wc";

import { formatCellText, toSentenceCase } from "./format-cell-value";
import { DataCell, EmptyNoMatches, EmptyNothingYet, LoadingOverlay, LoadingRows } from "./list-page-cells";
import { type BulkAction, type ListPageConfig } from "./list-page-types";
import { BulkBar, Checkbox, ChoiceFilter, FilterChips, SearchBox, SortMenu } from "./list-page-controls";
import { getFilterOptions, getFilterValues, hasActiveFilters, type ListQuery } from "./list-page-query";
import { getHeaderFormat, getListSlot, readCellValue, type TableRow } from "./table-columns";
import { useListPageQuery } from "./use-list-page-query";

export type ViewControls = {
  config: ListPageConfig;
  query: ListQuery;
  replaceQuery: (query: ListQuery) => void;
};

export type ListPageProps<Row extends TableRow> = {
  config: ListPageConfig;
  /** Rows as your API returns them. Nested fields are read by key, like "customer.name". */
  rows: Row[];
  isLoading?: boolean;
  initialQuery?: ListQuery;
  learnMoreHref?: string;
  /** The actions shown while rows are selected. They are yours: the page only lists them and reports the click. */
  bulkActions?: BulkAction[];
  onBulkAction?: (actionId: string, ids: string[]) => void;
  /** The id of a row. Selection and onBulkAction use it. Defaults to the row's `id` field, then its position. */
  getRowId?: (row: Row, index: number) => string;
  /** Where the first column's link goes. Point it at the row's detail page. */
  getRowHref?: (row: Row) => string;
  /** The merchant clicked the primary action, "Create price list". Open your create page or form. */
  onCreate?: () => void;
  /** The merchant clicked "Export price lists". Not shown while there is nothing to export. */
  onExport?: () => void;
  /** The merchant clicked "Import price lists". */
  onImport?: () => void;
  /** Optional saved views. Pass the controls from the list-page-saved-views block. */
  renderViewControls?: (controls: ViewControls) => ReactNode;
};

function readDefaultRowId(row: TableRow, index: number): string {
  const id = readCellValue(row, "id");
  return typeof id === "string" || typeof id === "number" ? String(id) : String(index);
}

// Two rows can share an id (a repeated row, or an API that sends one twice). Selection needs ids that differ.
// The result is indexed by the row's position, so the same row object listed twice still gets two ids.
function makeRowIdsUnique<Row extends TableRow>(
  rows: readonly Row[],
  getRowId: (row: Row, index: number) => string,
): string[] {
  const seenIds = new Set<string>();
  return rows.map((row, index) => {
    const id = getRowId(row, index);
    let uniqueId = id;
    for (let attempt = index; seenIds.has(uniqueId); attempt++) uniqueId = `${id}-${attempt}`;
    seenIds.add(uniqueId);
    return uniqueId;
  });
}

export function ListPage<Row extends TableRow>({
  config,
  rows,
  isLoading = false,
  initialQuery,
  learnMoreHref,
  bulkActions = [],
  onBulkAction,
  getRowId = readDefaultRowId,
  getRowHref,
  onCreate,
  onExport,
  onImport,
  renderViewControls,
}: ListPageProps<Row>) {
  const { resource, columns } = config;
  const list = useListPageQuery(rows, config, initialQuery);
  const { query, page, pageCount, pageIndexes, matchingCount, updateQuery, setFilter, replaceQuery, goToPage, clearAll } = list;
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const instanceId = useElementId("list-page");
  const tableRef = useRef<HTMLElementTagNameMap["s-table"]>(null);
  useWcEvent(tableRef, "nextpage", () => goToPage(page + 1));
  useWcEvent(tableRef, "previouspage", () => goToPage(page - 1));

  const rowIds = useMemo(() => makeRowIdsUnique(rows, getRowId), [rows, getRowId]);
  const filterOptions = useMemo(
    () => config.filters.map((filter) => getFilterOptions(filter, config, rows)),
    [config, rows],
  );

  // A new search, filter, sort or page clears the selection, as the admin does (WRD-26).
  useEffect(() => {
    setSelectedIds([]);
  }, [query]);

  const isNothingYet = !isLoading && rows.length === 0;
  const pageIds = pageIndexes.map((index) => rowIds[index]);
  const areAllSelected = pageIndexes.length > 0 && selectedIds.length === pageIndexes.length;
  const hasSearch = config.searchKeys.length > 0;
  const shownFilters = config.filters.filter((_, index) => filterOptions[index].length > 0);
  const emptyDescription = resource.emptyDescription ?? `${toSentenceCase(resource.plural)} you create show up here`;

  function toggleRow(id: string): void {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((selectedId) => selectedId !== id) : [...current, id],
    );
  }

  function runBulkAction(actionId: string): void {
    onBulkAction?.(actionId, selectedIds);
    setSelectedIds([]);
  }

  const filters = (
    <s-stack slot="filters" direction="block" gap="small-200">
      {renderViewControls?.({ config, query, replaceQuery })}
      <s-grid gap="small-200" gridTemplateColumns={`${hasSearch ? "1fr " : ""}${"auto ".repeat(shownFilters.length + 1).trim()}`}>
        {hasSearch && <SearchBox resource={resource} value={query.search} onChange={(search) => updateQuery({ search })} />}
        {config.filters.map((filter, index) =>
          filterOptions[index].length === 0 ? null : (
            <ChoiceFilter
              key={filter.key}
              label={filter.label}
              options={filterOptions[index]}
              values={getFilterValues(query, filter.key)}
              onChange={(values) => setFilter(filter.key, values)}
            />
          ),
        )}
        <SortMenu sorts={config.sorts} sortId={query.sort} onChange={(sort) => updateQuery({ sort })} />
      </s-grid>
      <FilterChips filters={config.filters} query={query} onChange={setFilter} onClearAll={clearAll} />
    </s-stack>
  );

  return (
    <s-page heading={toSentenceCase(resource.plural)} inlineSize="large">
      <s-button slot="primary-action" variant="primary" onClick={onCreate}>
        {`Create ${resource.singular}`}
      </s-button>
      {!isNothingYet && (
        <s-button slot="secondary-actions" variant="secondary" onClick={onExport}>
          {`Export ${resource.plural}`}
        </s-button>
      )}
      <s-button slot="secondary-actions" variant="secondary" onClick={onImport}>
        {`Import ${resource.plural}`}
      </s-button>

      <s-section padding={isNothingYet ? "base" : "none"} accessibilityLabel={toSentenceCase(resource.plural)}>
        {isNothingYet ? (
          <EmptyNothingYet
            resource={resource}
            emptyDescription={emptyDescription}
            learnMoreHref={learnMoreHref}
            onCreate={onCreate}
          />
        ) : (
          <div className="relative">
            {isLoading && <LoadingOverlay resource={resource} />}
            <s-table
              ref={tableRef}
              paginate={pageCount > 1}
              loading={isLoading}
              hasPreviousPage={page > 1}
              hasNextPage={page < pageCount}
            >
              {selectedIds.length > 0 ? (
                <BulkBar
                  config={config}
                  actions={bulkActions}
                  selectedCount={selectedIds.length}
                  pageSize={pageIndexes.length}
                  onAction={runBulkAction}
                />
              ) : (
                filters
              )}
              <s-table-header-row>
                {columns.map((column, index) => (
                  <s-table-header
                    key={column.key}
                    listSlot={getListSlot(columns, index)}
                    format={getHeaderFormat(column.format)}
                  >
                    {index === 0 ? (
                      <s-stack direction="inline" gap="small" alignItems="center">
                        <Checkbox
                          label={`Select all ${resource.plural} on this page`}
                          checked={areAllSelected}
                          isIndeterminate={selectedIds.length > 0 && !areAllSelected}
                          onToggle={() => setSelectedIds(areAllSelected ? [] : pageIds)}
                        />
                        <s-text>{column.label}</s-text>
                      </s-stack>
                    ) : (
                      column.label
                    )}
                  </s-table-header>
                ))}
              </s-table-header-row>
              <s-table-body>
                {isLoading && <LoadingRows columnCount={columns.length} />}
                {!isLoading && matchingCount === 0 && (
                  <EmptyNoMatches resource={resource} isSearchOnly={!hasActiveFilters(query)} onClearAll={clearAll} />
                )}
                {pageIndexes.map((rowIndex) => {
                  const row = rows[rowIndex];
                  const id = rowIds[rowIndex];
                  const checkboxId = `${instanceId}-row-${rowIndex}-checkbox`;
                  return (
                    <s-table-row key={id} clickDelegate={checkboxId}>
                      {columns.map((column, index) => (
                        <s-table-cell key={column.key}>
                          {index === 0 ? (
                            <s-stack direction="inline" gap="small" alignItems="center">
                              <Checkbox
                                id={checkboxId}
                                label={`Select ${formatCellText(column, row)}`}
                                checked={selectedIds.includes(id)}
                                onToggle={() => toggleRow(id)}
                              />
                              <DataCell column={column} row={row} isPrimary href={getRowHref?.(row)} />
                            </s-stack>
                          ) : (
                            <DataCell column={column} row={row} isPrimary={false} />
                          )}
                        </s-table-cell>
                      ))}
                    </s-table-row>
                  );
                })}
              </s-table-body>
            </s-table>
          </div>
        )}
      </s-section>
    </s-page>
  );
}
