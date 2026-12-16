import { describe, expect, it } from "vitest";

import {
  MAX_IMPORT_FILE_BYTES,
  ROW_ERROR_PAGE_SIZE,
  buildRowErrorsCsv,
  classifyChosenFile,
  clampRowErrorPage,
  describeCanceledImport,
  describeCleanImportToast,
  describeFailedImport,
  describeFailedRows,
  describeFinishedHeading,
  describeImportProgress,
  describeTooLargeFile,
  describeWrongType,
  escapeCsvCell,
  getRowErrorPage,
  getRowErrorPageCount,
  hasKnownProgress,
  progressBarValue,
  type ImportRowError,
} from "./import-job";

function rowError(rowNumber: number, problem = "Enter a percent from 0 to 100", fix = "Use a whole number from 0 to 100"): ImportRowError {
  return { rowNumber, problem, fix };
}

function makeRowErrors(count: number): ImportRowError[] {
  return Array.from({ length: count }, (_, index) => rowError(index + 1, `Problem ${index + 1}`, `Fix ${index + 1}`));
}

describe("classifyChosenFile", () => {
  it("accepts a .csv file at the size limit, including an uppercase extension", () => {
    expect(classifyChosenFile({ name: "Prices.CSV", type: "", size: MAX_IMPORT_FILE_BYTES }, MAX_IMPORT_FILE_BYTES)).toBe("ready");
    expect(classifyChosenFile({ name: "notes.txt", type: "text/csv", size: 10 }, MAX_IMPORT_FILE_BYTES)).toBe("ready");
  });

  it("rejects a file that is not a CSV, and a CSV past the size limit", () => {
    expect(classifyChosenFile({ name: "prices.pdf", type: "application/pdf", size: 10 }, MAX_IMPORT_FILE_BYTES)).toBe("wrong-type");
    expect(classifyChosenFile({ name: "prices.csv", type: "text/csv", size: MAX_IMPORT_FILE_BYTES + 1 }, MAX_IMPORT_FILE_BYTES)).toBe("too-large");
  });
});

describe("import copy", () => {
  it("names the size limit in megabytes and the rows done", () => {
    expect(describeTooLargeFile(MAX_IMPORT_FILE_BYTES, "")).toBe("That file is too large. Choose a CSV under 15 megabytes.");
    expect(describeImportProgress(40, 200)).toBe("40 of 200 price lists");
    expect(describeImportProgress(12000, 20000)).toBe("12,000 of 20,000 price lists");
  });

  it("puts the file name in the rejection, and leaves it out when a drop gave no name", () => {
    expect(describeTooLargeFile(MAX_IMPORT_FILE_BYTES, "wholesale-prices.csv")).toBe(
      "wholesale-prices.csv is too large. Choose a CSV under 15 megabytes.",
    );
    expect(describeWrongType("prices.pdf")).toBe("prices.pdf isn’t a CSV. Choose a .csv file.");
    expect(describeWrongType("")).toBe("That file isn’t a CSV. Choose a .csv file.");
  });

  it("uses the past tense and a count for a clean finish", () => {
    expect(describeCleanImportToast(200)).toBe("200 price lists imported");
    expect(describeCleanImportToast(1)).toBe("1 price list imported");
  });

  it("says how many rows need a fix, and does not call a lost connection a failed import", () => {
    expect(describeFinishedHeading(160, 40)).toBe("160 price lists imported");
    expect(describeFailedRows(160, 40)).toBe("40 rows need a fix. Nothing was imported for those rows.");
    expect(describeFailedRows(160, 1)).toBe("1 row needs a fix. Nothing was imported for that row.");
    expect(describeFinishedHeading(0, 40)).toBe("No price lists imported");
    expect(describeFailedRows(0, 40)).toBe("40 rows need a fix. Nothing was imported.");
  });
});

describe("describeFailedImport", () => {
  it("says how many price lists went in before the import stopped, and never calls those couldn’t be imported", () => {
    expect(describeFailedImport(80)).toBe("80 price lists were imported before the import stopped");
    expect(describeFailedImport(1)).toBe("1 price list was imported before the import stopped");
    expect(describeFailedImport(1200)).toBe("1,200 price lists were imported before the import stopped");
    expect(describeFailedImport(80)).not.toMatch(/couldn’t be imported/);
  });

  it("says nothing was imported when the count is zero", () => {
    expect(describeFailedImport(0)).toBe("Nothing was imported");
  });

  it("sends the merchant to the price lists when the server could not count what was imported", () => {
    expect(describeFailedImport(null)).toBe(
      "This page can’t tell how many price lists were imported. Check the price lists before you try again",
    );
  });
});

describe("describeCanceledImport", () => {
  it("says the imported price lists stay imported", () => {
    expect(describeCanceledImport(80)).toBe("80 price lists were imported before the import stopped, and they stay imported");
    expect(describeCanceledImport(1)).toBe("1 price list was imported before the import stopped, and it stays imported");
  });

  it("says nothing was imported when the import stopped before any row", () => {
    expect(describeCanceledImport(0)).toBe("Nothing was imported");
  });
});

describe("progress", () => {
  it("treats a missing total as unknown, and keeps the bar inside max", () => {
    expect(hasKnownProgress(null, null)).toBe(false);
    expect(hasKnownProgress(4, null)).toBe(false);
    expect(hasKnownProgress(0, 0)).toBe(false);
    expect(hasKnownProgress(40, 200)).toBe(true);
    expect(progressBarValue(250, 200)).toBe(200);
    expect(progressBarValue(-1, 200)).toBe(0);
  });
});

describe("row error pages", () => {
  it("pages through every row, with no cap, and clamps a page that is past the end", () => {
    const rowErrors = makeRowErrors(2501);

    expect(getRowErrorPageCount(2501)).toBe(251);
    expect(getRowErrorPage(rowErrors, 1)).toHaveLength(ROW_ERROR_PAGE_SIZE);
    expect(getRowErrorPage(rowErrors, 1).map((row) => row.rowNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(getRowErrorPage(rowErrors, 251).map((row) => row.rowNumber)).toEqual([2501]);
    expect(clampRowErrorPage(9999, 2501)).toBe(251);
    expect(rowErrors).toHaveLength(2501);
  });
});

describe("escapeCsvCell", () => {
  it("turns cells that start with =, +, - or @ into text a spreadsheet will not run", () => {
    for (const value of ["=1+1", "+1", "-1", "@SUM(A1)"]) {
      const cell = escapeCsvCell(value);
      const parsed = cell.startsWith('"') ? cell.slice(1, -1).replaceAll('""', '"') : cell;

      expect(parsed.startsWith("'")).toBe(true);
      expect(parsed.slice(1)).toBe(value);
    }
  });

  it("also escapes a cell that starts with a tab or a carriage return, which a spreadsheet can run as a formula", () => {
    for (const value of ["\t=1+1", "\r=1+1", "\tSUM(A1)", "\rhello"]) {
      const cell = escapeCsvCell(value);
      const parsed = cell.startsWith('"') ? cell.slice(1, -1).replaceAll('""', '"') : cell;

      expect(cell.startsWith('"')).toBe(true);
      expect(parsed).toBe(`'${value}`);
    }
  });

  it("leaves an ordinary cell alone, and quotes a cell that contains a comma or a quote", () => {
    expect(escapeCsvCell("Enter a percent from 0 to 100")).toBe("Enter a percent from 0 to 100");
    expect(escapeCsvCell('Say "hello", then stop')).toBe('"Say ""hello"", then stop"');
  });

  it("escapes formula cells in a download of every row", () => {
    const csv = buildRowErrorsCsv([
      rowError(18, "=CMD()", "Use a whole number from 0 to 100"),
      rowError(19, "Enter a currency", "+SUM(A1)"),
    ]);

    expect(csv.split("\n")).toEqual([
      "Row,Problem,Fix",
      '18,"\'=CMD()",Use a whole number from 0 to 100',
      '19,Enter a currency,"\'+SUM(A1)"',
    ]);
    expect(buildRowErrorsCsv(makeRowErrors(2500)).split("\n")).toHaveLength(2501);
  });
});
