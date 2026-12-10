"use client";

import { type ReactNode } from "react";

import {
  NoMatchesEmptyState,
  NothingYetEmptyState,
  SetupNeededEmptyState,
} from "./empty-states";
import { toSentenceCase } from "./empty-state-text";
import { type EmptyStateResource, type TableColumnLabel, type UnconfiguredFeature } from "./empty-state-types";

// A page whose resource doesn't exist yet. The page keeps its heading, and the empty state holds the one primary action.
export function NothingYetPage({
  resource,
  learnMoreHref,
  onCreate,
}: {
  resource: EmptyStateResource;
  learnMoreHref?: string;
  onCreate: () => void;
}) {
  return (
    <s-page heading={toSentenceCase(resource.plural)}>
      <s-section padding="base" accessibilityLabel={toSentenceCase(resource.plural)}>
        <NothingYetEmptyState resource={resource} learnMoreHref={learnMoreHref} onCreate={onCreate} />
      </s-section>
    </s-page>
  );
}

// A page for a feature that isn't set up. The empty state is the page, and its one primary action starts setup.
export function SetupNeededPage({
  feature,
  learnMoreHref,
  onSetUp,
}: {
  feature: UnconfiguredFeature;
  learnMoreHref?: string;
  onSetUp: () => void;
}) {
  return (
    <s-page heading={feature.pageHeading}>
      <s-section padding="base" accessibilityLabel={feature.pageHeading}>
        <SetupNeededEmptyState feature={feature} learnMoreHref={learnMoreHref} onSetUp={onSetUp} />
      </s-section>
    </s-page>
  );
}

// A table that a search or filter has emptied. The empty state goes straight in the table body, and the table
// shows it when there are no rows. The table hides its header row while it is empty, but the header row still
// has to be there: it tells the empty state how many columns to span.
export function NoMatchesPage({
  resource,
  columns,
  isSearchOnly,
  filterControls,
  onClear,
}: {
  resource: EmptyStateResource;
  columns: TableColumnLabel[];
  isSearchOnly: boolean;
  /** Your search field and the chips for the filters that are on. They stay above the empty state so the merchant can change them. */
  filterControls?: ReactNode;
  onClear: () => void;
}) {
  return (
    <s-page heading={toSentenceCase(resource.plural)} inlineSize="large">
      <s-section padding="none" accessibilityLabel={toSentenceCase(resource.plural)}>
        <s-table>
          {filterControls && <s-stack slot="filters">{filterControls}</s-stack>}
          <s-table-header-row>
            {columns.map((column) => (
              <s-table-header key={column.label} format={column.isNumeric ? "numeric" : undefined}>
                {column.label}
              </s-table-header>
            ))}
          </s-table-header-row>
          <s-table-body>
            <NoMatchesEmptyState resource={resource} isSearchOnly={isSearchOnly} onClear={onClear} />
          </s-table-body>
        </s-table>
      </s-section>
    </s-page>
  );
}
