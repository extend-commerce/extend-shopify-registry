import { type ImportJob, type ImportRowError } from "@/registry/extend-shopify/blocks/import-page/import-job";

export const SAMPLE_FILE_NAME = "wholesale-prices.csv";

export const SAMPLE_PRICE_LIST_CSV = ["name,currency,percent off", "Standard wholesale,USD,10", "Euro wholesale,EUR,15"].join("\n");

const LONG_FILE_NAME = `${"international-distributor-contract-".repeat(6)}prices.csv`;
const LONG_PROBLEM =
  "The percent off is not a number this price list can store and the currency is not one this shop sells in so this row was left out";
const LONG_FIX =
  "Enter a whole number from 0 to 100 for the percent off and use a currency this shop already sells in such as USD";
const UNBROKEN_PROBLEM = "PercentOffValueThatIsNotANumberAndRunsOnWithoutASpaceSoTheCellMustWrapOnANarrowPage";

const WORST_CASE_ROW_COUNT = 2500;

function sampleRow(rowNumber: number): ImportRowError {
  if (rowNumber === 18) {
    return { rowNumber, problem: "Enter a percent from 0 to 100", fix: "Use a whole number from 0 to 100" };
  }
  return { rowNumber, problem: "Enter a currency this shop sells in", fix: "Use a currency code such as USD" };
}

function sampleRows(count: number): ImportRowError[] {
  return Array.from({ length: count }, (_, index) => sampleRow(index + 1));
}

function worstCaseRows(): ImportRowError[] {
  return Array.from({ length: WORST_CASE_ROW_COUNT }, (_, index) => {
    const rowNumber = index + 1;
    if (rowNumber === 1) return { rowNumber, problem: UNBROKEN_PROBLEM, fix: LONG_FIX };
    if (rowNumber === 2) return { rowNumber, problem: "=1+1", fix: "+SUM(A1)" };
    return { rowNumber, problem: LONG_PROBLEM, fix: LONG_FIX };
  });
}

const RUNNING: ImportJob = { phase: "running", fileName: SAMPLE_FILE_NAME, done: 40, total: 200 };

export function getImportPageScene(state: string): ImportJob {
  switch (state) {
    case "wrong-type":
      return { phase: "rejected", reason: "wrong-type", fileName: "prices.pdf" };
    case "too-large":
      return { phase: "rejected", reason: "too-large", fileName: SAMPLE_FILE_NAME };
    case "ready":
      return { phase: "ready", fileName: SAMPLE_FILE_NAME };
    case "uploading":
      return { phase: "uploading", fileName: SAMPLE_FILE_NAME };
    case "running-unknown":
      return { phase: "running", fileName: SAMPLE_FILE_NAME, done: null, total: null };
    case "running":
      return RUNNING;
    case "all-imported":
      return { phase: "finished", fileName: SAMPLE_FILE_NAME, importedCount: 200, rowErrors: [] };
    case "some-failed":
      return { phase: "finished", fileName: SAMPLE_FILE_NAME, importedCount: 160, rowErrors: sampleRows(40) };
    case "all-failed":
      return { phase: "finished", fileName: SAMPLE_FILE_NAME, importedCount: 0, rowErrors: sampleRows(3) };
    case "job-failed":
      return { phase: "failed", fileName: SAMPLE_FILE_NAME };
    case "progress-unavailable":
      return { phase: "progress-unavailable", fileName: SAMPLE_FILE_NAME };
    case "worst-case":
      return { phase: "finished", fileName: LONG_FILE_NAME, importedCount: 12345, rowErrors: worstCaseRows() };
    default:
      return { phase: "empty" };
  }
}
