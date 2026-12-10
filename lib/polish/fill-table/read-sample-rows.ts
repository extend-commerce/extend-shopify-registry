import { isPlainObject, type TableRow } from "@/registry/extend-shopify/blocks/list-page-table/table-columns";

export const MAXIMUM_SAMPLE_ROWS = 1000;

export type SampleRowsResult = { outcome: "rows"; rows: TableRow[] } | { outcome: "invalid"; message: string };

export type SampleRowsTextResult = SampleRowsResult | { outcome: "blank" };

const THOUSANDS = new Intl.NumberFormat("en-US");

function describeNotAList(value: unknown): string {
  if (isPlainObject(value)) return "That is one object. Wrap it in square brackets to make a list of rows, like [{ ... }].";
  return 'That is not a list of objects. Paste a list like [{ "name": "Ada" }, { "name": "Grace" }].';
}

/** Checks parsed JSON the way fill_table and the gallery's paste box both need: a list of 1 to 1,000 objects. */
export function readSampleRows(value: unknown): SampleRowsResult {
  if (!Array.isArray(value)) return { outcome: "invalid", message: describeNotAList(value) };
  if (value.length === 0) return { outcome: "invalid", message: "The list is empty. Add at least one row." };
  if (value.length > MAXIMUM_SAMPLE_ROWS) {
    return {
      outcome: "invalid",
      message: `The list has ${THOUSANDS.format(value.length)} rows. The most Polish reads is ${THOUSANDS.format(MAXIMUM_SAMPLE_ROWS)}. Send the first ${THOUSANDS.format(MAXIMUM_SAMPLE_ROWS)}, or a smaller sample.`,
    };
  }
  const badIndex = value.findIndex((row) => !isPlainObject(row));
  if (badIndex !== -1) {
    return { outcome: "invalid", message: `Row ${badIndex + 1} is not an object. Every row must look like { "name": "Ada" }.` };
  }
  return { outcome: "rows", rows: value.filter(isPlainObject) };
}

// Engines word JSON errors differently: some give a position, some a line and column, some neither.
export function describeJsonError(text: string, errorMessage: string): string {
  return `That is not valid JSON.${locateError(text, errorMessage)}`;
}

function locateError(text: string, errorMessage: string): string {
  const lineAndColumn = /line (\d+) column (\d+)/.exec(errorMessage);
  if (lineAndColumn) return ` Check near line ${lineAndColumn[1]}, column ${lineAndColumn[2]}.`;
  const position = /position (\d+)/.exec(errorMessage);
  if (!position) return " Check for a missing comma, quote or bracket.";
  const before = text.slice(0, Number(position[1]));
  const line = before.split("\n").length;
  const column = before.length - before.lastIndexOf("\n");
  return ` Check near line ${line}, column ${column}.`;
}

export function readSampleRowsFromText(text: string): SampleRowsTextResult {
  if (text.trim() === "") return { outcome: "blank" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "";
    return { outcome: "invalid", message: describeJsonError(text, errorMessage) };
  }
  return readSampleRows(parsed);
}
