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

const ROW_PROBLEMS: readonly { problem: string; fix: string }[] = [
  { problem: "Enter a percent from 0 to 100", fix: "Use a whole number from 0 to 100" },
  { problem: "Enter a currency this shop sells in", fix: "Use a currency code such as USD" },
  { problem: "The name is empty", fix: "Give every price list a name" },
  { problem: "A price list named Standard wholesale is already in this file", fix: "Rename one of the two, or delete the repeated row" },
  { problem: "The percent off has a % sign", fix: "Remove the % sign and keep the number, like 15" },
  { problem: "The currency EURO is not a three-letter code", fix: "Use EUR" },
  { problem: "The name is longer than 255 characters", fix: "Shorten the name to 255 characters or fewer" },
  { problem: "This row has 2 columns and the file needs 3", fix: "Add the missing column, even when it is empty" },
];

const LONG_PROBLEMS: readonly string[] = [
  LONG_PROBLEM,
  "The percent off is written as a range, 10 to 15, and the importer only accepts one number for each price list so this row was left out",
  "The currency column holds a country name, and this shop sells in a currency code, so the importer could not match it to any market",
  "The name matches two existing price lists that differ only by capital letters, so the importer could not tell which one to update",
];

const SOME_FAILED_COUNT = 40;

// Row numbers are positions in the merchant's file, so they start past the header and skip the rows that imported.
function someFailedRows(): ImportRowError[] {
  return Array.from({ length: SOME_FAILED_COUNT }, (_, index) => {
    const { problem, fix } = ROW_PROBLEMS[(index * 3 + Math.floor(index / 8)) % ROW_PROBLEMS.length];
    return { rowNumber: 14 + index * 4 + (index % 3), problem, fix };
  });
}

function allFailedRows(): ImportRowError[] {
  return [
    { rowNumber: 4, ...ROW_PROBLEMS[1] },
    { rowNumber: 9, ...ROW_PROBLEMS[0] },
    { rowNumber: 22, ...ROW_PROBLEMS[2] },
  ];
}

function worstCaseRows(): ImportRowError[] {
  return Array.from({ length: WORST_CASE_ROW_COUNT }, (_, index) => {
    const rowNumber = index + 1;
    if (rowNumber === 1) return { rowNumber, problem: UNBROKEN_PROBLEM, fix: LONG_FIX };
    if (rowNumber === 2) return { rowNumber, problem: "=1+1", fix: "+SUM(A1)" };
    return { rowNumber, problem: LONG_PROBLEMS[index % LONG_PROBLEMS.length], fix: LONG_FIX };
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
      return { phase: "finished", fileName: SAMPLE_FILE_NAME, importedCount: 160, rowErrors: someFailedRows() };
    case "all-failed":
      return { phase: "finished", fileName: SAMPLE_FILE_NAME, importedCount: 0, rowErrors: allFailedRows() };
    case "canceling":
      return { phase: "canceling", fileName: SAMPLE_FILE_NAME };
    case "canceled":
      return { phase: "canceled", fileName: SAMPLE_FILE_NAME, importedCount: 80 };
    case "job-failed":
      return { phase: "failed", fileName: SAMPLE_FILE_NAME, importedCount: 80, rowErrors: allFailedRows() };
    case "job-failed-nothing":
      return { phase: "failed", fileName: SAMPLE_FILE_NAME, importedCount: 0, rowErrors: [] };
    case "job-failed-unknown":
      return { phase: "failed", fileName: SAMPLE_FILE_NAME, importedCount: null, rowErrors: [] };
    case "progress-unavailable":
      return { phase: "progress-unavailable", fileName: SAMPLE_FILE_NAME };
    case "worst-case":
      return { phase: "finished", fileName: LONG_FILE_NAME, importedCount: 12345, rowErrors: worstCaseRows() };
    default:
      return { phase: "empty" };
  }
}
