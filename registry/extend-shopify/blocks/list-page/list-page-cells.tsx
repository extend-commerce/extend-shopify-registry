import { STATUS_LABELS, STATUS_TONES, type PriceList, type PriceListStatus } from "./price-list";
import { PAGE_SIZE } from "./price-list-query";

export function StatusBadge({ status }: { status: PriceListStatus }) {
  return <s-badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</s-badge>;
}

function keepOnPage(event: Event): void {
  event.preventDefault();
}

// Long names truncate on purpose (DES-12). The cap is narrower on phones so the status badge beside the name keeps its place.
// The full name stays available on hover and to screen readers.
export function PriceListName({ priceList, href }: { priceList: PriceList; href?: string }) {
  return (
    <div className="max-w-48 truncate sm:max-w-md" title={priceList.name}>
      <s-link href={href ?? "#"} onClick={href ? undefined : keepOnPage}>
        {priceList.name}
      </s-link>
    </div>
  );
}

// Blank rows hold the table at page height while `loading` on s-table dims it.
export function LoadingRows({ columnCount }: { columnCount: number }) {
  return Array.from({ length: PAGE_SIZE }, (_, rowIndex) => (
    <s-table-row key={rowIndex}>
      {Array.from({ length: columnCount }, (_, cellIndex) => (
        <s-table-cell key={cellIndex}>{" "}</s-table-cell>
      ))}
    </s-table-row>
  ));
}

// s-table `loading` only dims its rows, so the spinner and its visible text are ours. Put it in a relative parent.
export function LoadingOverlay() {
  return (
    <div role="status" className="absolute inset-x-0 top-0 z-10 flex items-center justify-center gap-2 pt-24">
      <s-spinner size="base" accessibilityLabel="Loading price lists" />
      <s-text>Loading price lists</s-text>
    </div>
  );
}

export function EmptyNothingYet({ learnMoreHref }: { learnMoreHref?: string }) {
  return (
    <s-empty-state heading="Create your first price list">
      <s-icon slot="graphic" type="price-list" />
      <s-text slot="subheading">
        Price lists set the prices a group of customers pays. Create one, then add the customers who should see it.
      </s-text>
      {learnMoreHref && (
        <s-button
          slot="secondary-actions"
          variant="secondary"
          href={learnMoreHref}
          accessibilityLabel="Learn more about price lists"
        >
          Learn more
        </s-button>
      )}
      <s-button slot="primary-action" variant="primary">
        Create price list
      </s-button>
    </s-empty-state>
  );
}

// Goes inside s-table-body. The table shows it by itself when there are no rows and it is not loading.
export function EmptyNoMatches({ isSearchOnly, onClearAll }: { isSearchOnly: boolean; onClearAll: () => void }) {
  return (
    <s-empty-state heading={isSearchOnly ? "No price lists match that search" : "No price lists match those filters"}>
      <s-icon slot="graphic" type="search" />
      <s-text slot="subheading">
        {isSearchOnly ? "Try a different search term." : "Try changing the filters or the search term."}
      </s-text>
      <s-button slot="secondary-actions" variant="secondary" onClick={onClearAll}>
        {isSearchOnly ? "Clear search" : "Clear all filters"}
      </s-button>
    </s-empty-state>
  );
}
