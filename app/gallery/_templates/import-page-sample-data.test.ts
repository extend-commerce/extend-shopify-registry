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
    expect(partial.phase === "finished" && partial.rowErrors).toHaveLength(40);
    expect(partial.phase === "finished" && partial.rowErrors[17]).toMatchObject({
      rowNumber: 18,
      problem: "Enter a percent from 0 to 100",
    });
    expect(failed).toMatchObject({ phase: "finished", importedCount: 0 });
  });

  it("does not describe a lost connection as a failed import", () => {
    expect(getImportPageScene("progress-unavailable").phase).toBe("progress-unavailable");
    expect(getImportPageScene("job-failed").phase).toBe("failed");
  });

  it("gives the worst case thousands of rows, a long file name and a formula-like cell", () => {
    const job = getImportPageScene("worst-case");
    if (job.phase !== "finished") throw new Error("The worst case is a finished import");

    expect(job.rowErrors.length).toBeGreaterThanOrEqual(2500);
    expect(job.fileName.length).toBeGreaterThan(120);
    expect(job.importedCount).toBe(12345);
    expect(job.rowErrors[1]?.problem.startsWith("=")).toBe(true);
    expect(job.rowErrors[0]?.problem.includes(" ")).toBe(false);
  });
});
