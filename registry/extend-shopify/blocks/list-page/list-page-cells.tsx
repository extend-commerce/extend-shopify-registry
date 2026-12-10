import { formatCellText, formatStatusLabel, isCellEmpty } from "./format-cell-value";
import { type Resource } from "./list-page-types";
import { PAGE_SIZE } from "./list-page-query";
import { readCellValue, type BadgeTone, type TableColumn, type TableRow } from "./table-columns";

const NEUTRAL_TONE: BadgeTone = "neutral";

function StatusBadge({ column, row }: { column: TableColumn; row: TableRow }) {
  const value = readCellValue(row, column.key);
  const key = String(value);
  const tone = column.statusTones && Object.hasOwn(column.statusTones, key) ? column.statusTones[key] : NEUTRAL_TONE;
  return <s-badge tone={tone}>{formatStatusLabel(value)}</s-badge>;
}

// Long text truncates on purpose (DES-12). The cap is narrower on phones so a badge beside the name keeps its place.
// The full text stays available on hover and to screen readers.
// Without an href the name is plain text: a link to nowhere would trap keyboard focus and mislead screen readers.
function PrimaryCell({ column, row, href }: { column: TableColumn; row: TableRow; href?: string }) {
  const text = formatCellText(column, row);
  return (
    <div className="max-w-48 truncate sm:max-w-md" title={text}>
      {href ? <s-link href={href}>{text}</s-link> : text}
    </div>
  );
}

function TextCell({ text }: { text: string }) {
  return (
    <div className="max-w-md truncate" title={text}>
      {text}
    </div>
  );
}

/** The first column links to the row's page. Point `href` at your detail page. */
export function DataCell({
  column,
  row,
  isPrimary,
  href,
}: {
  column: TableColumn;
  row: TableRow;
  isPrimary: boolean;
  href?: string;
}) {
  if (column.format === "status" && !isCellEmpty(column, row)) return <StatusBadge column={column} row={row} />;
  if (isPrimary) return <PrimaryCell column={column} row={row} href={href} />;
  const text = formatCellText(column, row);
  if (column.format === "text" || column.format === "long-text") return <TextCell text={text} />;
  return <>{text}</>;
}

// Blank rows hold the table at page height while `loading` on s-table dims it.
export function LoadingRows({ columnCount }: { columnCount: number }) {
  return Array.from({ length: PAGE_SIZE }, (_, rowIndex) => (
    <s-table-row key={rowIndex}>
      {Array.from({ length: columnCount }, (_, cellIndex) => (
        <s-table-cell key={cellIndex}>{" "}</s-table-cell>
      ))}
    </s-table-row>
  ));
}

// s-table `loading` only dims its rows, so the spinner and its visible text are ours. Put it in a relative parent.
export function LoadingOverlay({ resource }: { resource: Resource }) {
  return (
    <div role="status" className="absolute inset-x-0 top-0 z-10 flex items-center justify-center gap-2 pt-24">
      <s-spinner size="base" accessibilityLabel={`Loading ${resource.plural}`} />
      <s-text>{`Loading ${resource.plural}`}</s-text>
    </div>
  );
}

export function EmptyNothingYet({
  resource,
  emptyDescription,
  learnMoreHref,
  onCreate,
}: {
  resource: Resource;
  emptyDescription: string;
  learnMoreHref?: string;
  onCreate?: () => void;
}) {
  return (
    <s-empty-state heading={`Create your first ${resource.singular}`}>
      <s-icon slot="graphic" type={resource.emptyIcon ?? "list-bulleted"} />
      <s-text slot="subheading">{emptyDescription}</s-text>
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

// Goes inside s-table-body. The table shows it by itself when there are no rows and it is not loading.
export function EmptyNoMatches({
  resource,
  isSearchOnly,
  onClearAll,
}: {
  resource: Resource;
  isSearchOnly: boolean;
  onClearAll: () => void;
}) {
  return (
    <s-empty-state heading={isSearchOnly ? `No ${resource.plural} match that search` : `No ${resource.plural} match those filters`}>
      <s-icon slot="graphic" type="search" />
      <s-text slot="subheading">
        {isSearchOnly ? "Try a different search term" : "Try changing the filters or the search term"}
      </s-text>
      <s-button slot="secondary-actions" variant="secondary" onClick={onClearAll}>
        {isSearchOnly ? "Clear search" : "Clear all filters"}
      </s-button>
    </s-empty-state>
  );
}
