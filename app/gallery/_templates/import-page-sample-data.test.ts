import { describe, expect, it } from "vitest";

import { PREVIEW_DEFINITIONS } from "./preview-definitions";
import { getImportPageScene, SAMPLE_FILE_NAME } from "./import-page-sample-data";

describe("getImportPageScene", () => {
  it("has a job for every preview state", () => {
    for (const state of PREVIEW_DEFINITIONS["import-page"].states) {
      expect(getImportPageScene(state.key).phase).not.toBe("");
    }
  });

  it("starts with no file, and a ready file can be started", () => {
    expect(getImportPageScene("no-file")).toEqual({ phase: "empty" });
    expect(getImportPageScene("ready")).toEqual({ phase: "ready", fileName: SAMPLE_FILE_NAME });
  });

  it("keeps an unknown total unknown, and shows 40 of 200 when the total is known", () => {
    expect(getImportPageScene("running-unknown")).toMatchObject({ done: null, total: null });
    expect(getImportPageScene("running")).toMatchObject({ done: 40, total: 200 });
  });

  it("counts a clean finish, a partial finish and a finish where every row failed", () => {
    const imported = getImportPageScene("all-imported");
    const partial = getImportPageScene("some-failed");
    const failed = getImportPageScene("all-failed");

    expect(imported).toMatchObject({ phase: "finished", importedCount: 200, rowErrors: [] });
    expect(partial).toMatchObject({ phase: "finished", importedCount: 160 });
    expect(failed).toMatchObject({ phase: "finished", importedCount: 0 });
  });

  it("fills some-failed with 40 varied, realistic rows whose numbers are real positions in the file", () => {
    const job = getImportPageScene("some-failed");
    if (job.phase !== "finished") throw new Error("some-failed is a finished import");
    const rowNumbers = job.rowErrors.map((row) => row.rowNumber);
    const problemCounts = new Map<string, number>();
    for (const row of job.rowErrors) problemCounts.set(row.problem, (problemCounts.get(row.problem) ?? 0) + 1);

    expect(job.rowErrors).toHaveLength(40);
    expect(Math.min(...rowNumbers)).toBeGreaterThan(10);
    expect(rowNumbers).toEqual([...rowNumbers].sort((first, second) => first - second));
    expect(new Set(rowNumbers).size).toBe(40);
    expect(problemCounts.size).toBeGreaterThanOrEqual(6);
    expect(Math.max(...problemCounts.values())).toBeLessThanOrEqual(8);
  });

  it("gives all-failed three different problems on different rows", () => {
    const job = getImportPageScene("all-failed");
    if (job.phase !== "finished") throw new Error("all-failed is a finished import");

    expect(new Set(job.rowErrors.map((row) => row.problem)).size).toBe(3);
    expect(Math.min(...job.rowErrors.map((row) => row.rowNumber))).toBeGreaterThan(1);
  });

  it("shows a cancel in flight, and a cancel the server confirmed with the count imported before it", () => {
    expect(getImportPageScene("canceling").phase).toBe("canceling");
    expect(getImportPageScene("canceled")).toMatchObject({ phase: "canceled", importedCount: 80 });
  });

  it("shows a job that stopped after 80 rows, before any row, and with a count the server cannot give", () => {
    expect(getImportPageScene("job-failed")).toMatchObject({ phase: "failed", importedCount: 80 });
    expect(getImportPageScene("job-failed-nothing")).toMatchObject({ phase: "failed", importedCount: 0 });
    expect(getImportPageScene("job-failed-unknown")).toMatchObject({ phase: "failed", importedCount: null });
  });

  it("does not describe a lost connection as a failed import", () => {
    expect(getImportPageScene("progress-unavailable").phase).toBe("progress-unavailable");
  });

  it("gives the worst case thousands of rows, a long file name and a formula-like cell", () => {
    const job = getImportPageScene("worst-case");
    if (job.phase !== "finished") throw new Error("The worst case is a finished import");

    expect(job.rowErrors.length).toBeGreaterThanOrEqual(2500);
    expect(job.fileName.length).toBeGreaterThan(120);
    expect(job.importedCount).toBe(12345);
    expect(job.rowErrors[1]?.problem.startsWith("=")).toBe(true);
    expect(job.rowErrors[0]?.problem.includes(" ")).toBe(false);
    expect(new Set(job.rowErrors.slice(2, 40).map((row) => row.problem)).size).toBeGreaterThan(2);
  });
});
