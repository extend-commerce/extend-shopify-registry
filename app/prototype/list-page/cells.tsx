import { PAGE_SIZE } from "./price-list-query";
import {
  STATUS_LABELS,
  type PriceList,
  type PriceListStatus,
} from "./sample-data";

const STATUS_TONES: Record<PriceListStatus, "success" | "neutral" | "info"> = {
  active: "success",
  draft: "neutral",
  scheduled: "info",
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const numberFormatter = new Intl.NumberFormat("en-US");

export function formatDate(isoDate: string | null): string {
  return isoDate ? dateFormatter.format(new Date(isoDate)) : "Not set";
}

export function formatCount(count: number | null): string {
  return count === null ? "Not set" : numberFormatter.format(count);
}

export function formatPlural(count: number, singular: string, plural: string): string {
  return `${numberFormatter.format(count)} ${count === 1 ? singular : plural}`;
}

export function StatusBadge({ status }: { status: PriceListStatus }) {
  return (
    <s-badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</s-badge>
  );
}

function stopNavigation(event: Event) {
  event.preventDefault();
}

// Long names truncate on purpose; the full name stays available on hover and to screen readers.
export function PriceListName({ priceList }: { priceList: PriceList }) {
  return (
    <div className="max-w-md truncate" title={priceList.name}>
      <s-link href="#" onClick={stopNavigation}>
        {priceList.name}
      </s-link>
    </div>
  );
}

export function ResultCount({
  total,
  page,
}: {
  total: number;
  page: number;
}) {
  if (total === 0) return null;
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);
  const text =
    total <= PAGE_SIZE
      ? `Showing ${formatPlural(total, "price list", "price lists")}`
      : `Showing ${numberFormatter.format(first)} to ${numberFormatter.format(last)} of ${formatPlural(total, "price list", "price lists")}`;
  return (
    <div className="px-4 py-2">
      <s-text color="subdued">{text}</s-text>
    </div>
  );
}

export function EmptyNothingYet() {
  return (
    <s-empty-state heading="Create your first price list">
      <s-text slot="subheading">
        Price lists set the prices a group of customers pays. Create one, then
        add the customers who should see it.
      </s-text>
      <s-button slot="primary-action" variant="primary">
        Create price list
      </s-button>
      <s-button slot="secondary-actions" variant="secondary">
        Import price lists
      </s-button>
    </s-empty-state>
  );
}

export function EmptyNoMatches({
  isSearchOnly,
  onClear,
}: {
  isSearchOnly: boolean;
  onClear: () => void;
}) {
  return (
    <s-empty-state
      heading={
        isSearchOnly
          ? "No price lists match that search"
          : "No price lists match those filters"
      }
    >
      <s-text slot="subheading">
        {isSearchOnly
          ? "Try a different search term."
          : "Try changing the filters or the search term."}
      </s-text>
      <s-button slot="primary-action" variant="primary" onClick={onClear}>
        {isSearchOnly ? "Clear search" : "Clear all filters"}
      </s-button>
    </s-empty-state>
  );
}

// Blank rows hold the table at page height while `loading` on s-table shows Shopify's own spinner.
export function LoadingRows({ columnCount = 5 }: { columnCount?: number }) {
  return Array.from({ length: PAGE_SIZE }, (_, rowIndex) => (
    <s-table-row key={rowIndex}>
      {Array.from({ length: columnCount }, (_, cellIndex) => (
        <s-table-cell key={cellIndex}>{"\u00a0"}</s-table-cell>
      ))}
    </s-table-row>
  ));
}

// s-table `loading` only dims its rows, so the spinner and its visible text are ours. Put it in a relative parent.
export function LoadingOverlay() {
  return (
    <div
      role="status"
      className="absolute inset-0 z-10 flex items-center justify-center gap-2"
    >
      <s-spinner size="base" accessibilityLabel="Loading price lists" />
      <s-text>Loading price lists</s-text>
    </div>
  );
}
