import { MAXIMUM_SAMPLE_ROWS } from "@/lib/polish/fill-table/read-sample-rows";
import { type TableColumn, type TableRow } from "@/registry/extend-shopify/blocks/list-page/table-columns";

export const WORST_CASES = [
  { key: "long-values", label: "Long values" },
  { key: "empty-values", label: "Empty values" },
  { key: "one-row", label: "One row" },
  { key: "many-rows", label: "1,000 rows" },
] as const;

export type WorstCaseKey = (typeof WORST_CASES)[number]["key"];

export function findWorstCase(value: string): WorstCaseKey | undefined {
  return WORST_CASES.find((worstCase) => worstCase.key === value)?.key;
}

const LONG_TAIL =
  "with a name that keeps going, because real data does: regional exceptions, annual commitments and a note nobody trimmed";

// Cycles the three ways data is empty in the wild: null, an empty string, and no field at all.
const EMPTY_VALUES: readonly (string | null | undefined)[] = [null, "", undefined];

const TEXT_FORMATS: readonly TableColumn["format"][] = ["text", "long-text"];

function makeValuesLong(rows: readonly TableRow[], columns: readonly TableColumn[]): TableRow[] {
  const textKeys = columns.filter((column) => TEXT_FORMATS.includes(column.format)).map((column) => column.key);
  return rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => [
        key,
        textKeys.includes(key) && typeof value === "string" ? `${value} ${LONG_TAIL}` : value,
      ]),
    ),
  );
}

// Empties half the cells in a checkerboard, so every row and every column still has some real values.
function emptyEveryOtherValue(rows: readonly TableRow[], columns: readonly TableColumn[]): TableRow[] {
  return rows.map((row, rowIndex) => {
    const emptied: TableRow = { ...row };
    columns.forEach((column, columnIndex) => {
      if ((rowIndex + columnIndex) % 2 === 0) return;
      const empty = EMPTY_VALUES[(rowIndex + columnIndex) % EMPTY_VALUES.length];
      if (empty === undefined) delete emptied[column.key];
      else emptied[column.key] = empty;
    });
    return emptied;
  });
}

// Each repeat is a copy, so the rows are separate objects as they are when an API sends 1,000 of them.
function repeatToThousandRows(rows: readonly TableRow[]): TableRow[] {
  return Array.from({ length: MAXIMUM_SAMPLE_ROWS }, (_, index) => ({ ...rows[index % rows.length] }));
}

export function applyWorstCase(
  worstCase: WorstCaseKey,
  rows: readonly TableRow[],
  columns: readonly TableColumn[],
): TableRow[] {
  switch (worstCase) {
    case "long-values":
      return makeValuesLong(rows, columns);
    case "empty-values":
      return emptyEveryOtherValue(rows, columns);
    case "one-row":
      return rows.slice(0, 1);
    case "many-rows":
      return repeatToThousandRows(rows);
  }
}
