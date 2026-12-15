import { describe, expect, it } from "vitest";

import { getSampleReport } from "./price-list-report";
import { getReportView } from "./report-model";

const report = getSampleReport();

describe("getReportView", () => {
  it("shows a spinner on the first load, and a failure only when the request failed", () => {
    expect(getReportView({ report: null, isLoading: true }).kind).toBe("loading");
    expect(getReportView({ report: null, isLoading: false, hasFailed: true }).kind).toBe("failed");
  });

  it("does not call it a failure when nothing has failed and nothing has loaded yet", () => {
    expect(getReportView({ report: null }).kind).toBe("loading");
    expect(getReportView({ report: null, isLoading: false, hasFailed: false }).kind).toBe("loading");
  });

  it("keeps the previous numbers, marked as updating, while a newer range loads", () => {
    expect(getReportView({ report, isLoading: true })).toEqual({ kind: "ready", isUpdating: true, showStaleBanner: false });
  });

  it("shows the empty range when the breakdown has no rows", () => {
    expect(getReportView({ report: { ...report, rows: [] } }).kind).toBe("empty");
  });

  it("keeps the totals when the breakdown failed", () => {
    expect(getReportView({ report: { ...report, rows: null } }).kind).toBe("breakdown-failed");
  });

  it("keeps the previous numbers and asks for a retry when a newer range fails", () => {
    expect(getReportView({ report, hasFailed: true })).toEqual({ kind: "ready", isUpdating: false, showStaleBanner: true });
  });

  it("shows one failure banner when the newer range fails and the breakdown was already missing", () => {
    expect(getReportView({ report: { ...report, rows: null }, hasFailed: true })).toMatchObject({
      kind: "breakdown-failed",
      showStaleBanner: true,
    });
  });
});
