"use client";

import { readNothingYetDescription } from "./empty-state-text";
import { type EmptyStateResource, type UnconfiguredFeature } from "./empty-state-types";

const DEFAULT_ICON = "list-bulleted";

// Nothing has been created yet. The heading invites the first one, and the primary action creates it.
// Make the action do the real task, such as opening Shopify's own create flow with the Intents API (EMP-08).
export function NothingYetEmptyState({
  resource,
  learnMoreHref,
  onCreate,
}: {
  resource: EmptyStateResource;
  learnMoreHref?: string;
  onCreate: () => void;
}) {
  return (
    <s-empty-state heading={`Create your first ${resource.singular}`}>
      <s-icon slot="graphic" type={resource.icon ?? DEFAULT_ICON} />
      <s-text slot="subheading">{readNothingYetDescription(resource)}</s-text>
      {learnMoreHref && (
        <s-button
          slot="secondary-actions"
          variant="secondary"
          href={learnMoreHref}
          accessibilityLabel={`Learn more about ${resource.plural}`}
        >
          Learn more
        </s-button>
      )}
      <s-button slot="primary-action" variant="primary" onClick={onCreate}>
        {`Create ${resource.singular}`}
      </s-button>
    </s-empty-state>
  );
}

// A feature has no data because setup isn't done. The heading names that cause, and the action starts setup.
export function SetupNeededEmptyState({
  feature,
  learnMoreHref,
  onSetUp,
}: {
  feature: UnconfiguredFeature;
  learnMoreHref?: string;
  onSetUp: () => void;
}) {
  return (
    <s-empty-state heading={feature.heading}>
      <s-icon slot="graphic" type={feature.icon ?? "connect"} />
      <s-text slot="subheading">{feature.description}</s-text>
      {learnMoreHref && (
        <s-button
          slot="secondary-actions"
          variant="secondary"
          href={learnMoreHref}
          accessibilityLabel={`Learn more about ${feature.pageHeading}`}
        >
          Learn more
        </s-button>
      )}
      <s-button slot="primary-action" variant="primary" onClick={onSetUp}>
        {feature.actionLabel}
      </s-button>
    </s-empty-state>
  );
}

// Goes inside s-table-body. The table shows it by itself when there are no rows and it is not loading.
// It has no create action: the items exist, the filter hides them, so the one action changes the filter (WRD-25).
export function NoMatchesEmptyState({
  resource,
  isSearchOnly,
  onClear,
}: {
  resource: EmptyStateResource;
  /** True when a search term is the only thing narrowing the table. It words the heading and the action. */
  isSearchOnly: boolean;
  onClear: () => void;
}) {
  return (
    <s-empty-state heading={isSearchOnly ? `No ${resource.plural} match that search` : `No ${resource.plural} match those filters`}>
      <s-icon slot="graphic" type="search" />
      <s-text slot="subheading">
        {isSearchOnly ? "Try a different search term" : "Try changing the filters or the search term"}
      </s-text>
      <s-button slot="secondary-actions" variant="secondary" onClick={onClear}>
        {isSearchOnly ? "Clear search" : "Clear all filters"}
      </s-button>
    </s-empty-state>
  );
}
