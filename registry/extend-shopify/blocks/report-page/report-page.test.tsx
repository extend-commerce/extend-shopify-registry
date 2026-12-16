// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ReportPage } from "./report-page";
import { getSampleReport } from "./price-list-report";
import { type ReportRange } from "./report-range";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const range: ReportRange = { preset: "30" };

function renderPage(props: Partial<Parameters<typeof ReportPage>[0]> = {}): void {
  act(() => {
    root.render(
      <ReportPage
        range={range}
        onRangeChange={() => undefined}
        report={getSampleReport()}
        onRetry={() => undefined}
        onExport={() => undefined}
        backHref="/home"
        {...props}
      />,
    );
  });
}

function readTotalsRow(): string[] {
  const rows = container.querySelectorAll("s-table-body s-table-row");
  const lastRow = rows[rows.length - 1];
  return [...(lastRow?.querySelectorAll("s-table-cell") ?? [])].map((cell) => cell.textContent?.trim() ?? "");
}

function chooseRange(value: string): void {
  const select = container.querySelector("s-select");
  if (!select) throw new Error("No range select");
  act(() => {
    Reflect.set(select, "value", value);
    select.dispatchEvent(new Event("change"));
  });
}

function setDate(label: string, value: string): void {
  const field = container.querySelector(`s-date-field[label="${label}"]`);
  if (!field) throw new Error(`No date field ${label}`);
  act(() => {
    Reflect.set(field, "value", value);
    field.dispatchEvent(new Event("change"));
  });
}

function readFieldError(label: string): string | null {
  return container.querySelector(`s-date-field[label="${label}"]`)?.getAttribute("error") ?? null;
}

function badgeTones(): string[] {
  return [...container.querySelectorAll("s-badge")].map((badge) => badge.getAttribute("tone") ?? "");
}

function clickButton(text: string): void {
  const button = [...container.querySelectorAll("s-button")].find((candidate) => candidate.textContent === text);
  if (!button) throw new Error(`No button named ${text}`);
  act(() => {
    button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

describe("ReportPage", () => {
  it("shows the metric numbers, one badge each, and totals that match the cards", () => {
    renderPage();

    expect(container.querySelector("s-page")?.getAttribute("heading")).toBe("Price list report");
    expect(container.textContent).toContain("12");
    expect(container.textContent).toContain("48");
    expect(badgeTones()).toEqual(["success", "critical"]);
    expect([...container.querySelectorAll("s-badge")].map((badge) => badge.textContent)).toEqual(["4%", "4%"]);
    expect(readTotalsRow()).toEqual(["Total", "48", "66"]);
  });

  it("puts the totals in the table as a row that stays on every page, under their columns", () => {
    renderPage();
    const table = container.querySelector("s-table");

    expect(readTotalsRow()).toEqual(["Total", "48", "66"]);
    expect(container.textContent).not.toContain("Customers 48");

    act(() => {
      table?.dispatchEvent(new Event("nextpage"));
    });

    expect(container.textContent).toContain("Marketplace pricing");
    expect(readTotalsRow()).toEqual(["Total", "48", "66"]);
  });

  it("makes each metric number the strongest thing in its card", () => {
    renderPage();

    const numbers = [...container.querySelectorAll('s-section s-number[fontweight="bold"]')].map((number) => number.textContent);
    expect(numbers).toEqual(["12", "48"]);
  });

  it("draws no badge when a metric has no previous value", () => {
    const report = getSampleReport();
    report.metrics = [{ id: "returns", label: "Share of orders", value: 0, format: "rate", goodDirection: "down" }];

    renderPage({ report });

    expect(container.querySelectorAll("s-badge")).toHaveLength(0);
    expect(container.textContent).toContain("0%");
  });

  it("keeps the old numbers and says it is updating while a newer range loads", () => {
    renderPage({ isLoading: true });

    expect(container.textContent).toContain("12");
    expect(container.textContent).toContain("Updating the report");
    expect(container.querySelector("s-table")?.hasAttribute("loading")).toBe(true);
    expect(container.textContent).not.toContain("Loading report");
  });

  it("names the load on the first request and does not show numbers yet", () => {
    renderPage({ report: null, isLoading: true });

    expect(container.textContent).toContain("Loading report");
    expect(container.querySelector("s-table")).toBeNull();
  });

  it("offers a wider range when the period is empty, and hides that offer on the widest preset", () => {
    const onRangeChange = vi.fn();
    const report = { ...getSampleReport(), rows: [] };
    renderPage({ report, onRangeChange });

    expect(container.querySelector("s-empty-state")?.getAttribute("heading")).toBe("No price list activity in the last 30 days");
    expect(container.textContent).toContain("Try a longer range");
    clickButton("Show the last 90 days");
    expect(onRangeChange).toHaveBeenCalledWith({ preset: "90" });

    renderPage({ report, range: { preset: "90" } });
    expect(container.textContent).not.toContain("Show the last 90 days");
    expect(container.textContent).not.toContain("Try a longer range");
  });

  it("offers the last 90 days for a short custom range and not for one longer than 90 days", () => {
    const report = { ...getSampleReport(), rows: [] };
    renderPage({ report, range: { preset: "custom", start: "2026-03-01", end: "2026-03-31" } });

    expect(container.textContent).toContain("Show the last 90 days");

    renderPage({ report, range: { preset: "custom", start: "2026-01-01", end: "2026-06-30" } });

    expect(container.querySelector("s-empty-state")?.getAttribute("heading")).toBe(
      "No price list activity from Jan 1, 2026 to Jun 30, 2026",
    );
    expect(container.textContent).not.toContain("Show the last 90 days");
    expect(container.textContent).not.toContain("Try a longer range");
  });

  it("offers Retry when the whole report failed", () => {
    const onRetry = vi.fn();
    renderPage({ report: null, hasFailed: true, onRetry });

    expect(container.querySelector("s-banner")?.getAttribute("heading")).toBe("Report couldn’t be loaded");
    clickButton("Retry");
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("keeps the totals and offers Retry when only the breakdown failed", () => {
    renderPage({ report: { ...getSampleReport(), rows: null } });

    expect(container.textContent).toContain("12");
    expect(container.querySelector("s-banner")?.getAttribute("heading")).toBe("Breakdown couldn’t be loaded");
    expect(container.querySelector("s-table")).toBeNull();
  });

  it("spaces the breakdown banner from the metric cards by stacking them, not by touching them", () => {
    renderPage({ report: { ...getSampleReport(), rows: null } });

    const banner = container.querySelector("s-banner");
    expect(banner?.parentElement?.localName).toBe("s-stack");
    expect(banner?.parentElement?.querySelector("s-grid")).not.toBeNull();
  });

  it("exports every row and the totals through the callback", () => {
    const onExport = vi.fn();
    renderPage({ onExport });
    clickButton("Export report");

    expect(onExport).toHaveBeenCalledOnce();
    const csv = String(onExport.mock.calls[0]?.[0]);
    expect(csv.split("\n")).toHaveLength(14);
    expect(csv.endsWith("Total,48,66")).toBe(true);
  });

  it("returns to the first page when the range changes", () => {
    renderPage();
    const table = container.querySelector("s-table");
    act(() => {
      table?.dispatchEvent(new Event("nextpage"));
    });
    expect(container.textContent).toContain("Marketplace pricing");
    expect(container.textContent).not.toContain("Standard wholesale");

    renderPage({ range: { preset: "7" } });
    expect(container.textContent).toContain("Standard wholesale");
  });

  it("does not move the range or the numbers when Custom is chosen, until both dates are valid", () => {
    const onRangeChange = vi.fn();
    renderPage({ onRangeChange });

    chooseRange("custom");

    expect(onRangeChange).not.toHaveBeenCalled();
    expect(container.querySelector("s-date-field[label='Start date']")).not.toBeNull();
    expect(container.textContent).toContain("12");

    setDate("Start date", "2026-03-01");

    expect(onRangeChange).not.toHaveBeenCalled();
    expect(readFieldError("End date")).toBeNull();
    expect(readFieldError("Start date")).toBeNull();

    setDate("End date", "2026-03-31");

    expect(onRangeChange).toHaveBeenCalledExactlyOnceWith({ preset: "custom", start: "2026-03-01", end: "2026-03-31" });
  });

  it("says why when the end date is before the start date, and moves nothing", () => {
    const onRangeChange = vi.fn();
    renderPage({ onRangeChange });
    chooseRange("custom");
    setDate("Start date", "2026-03-31");

    setDate("End date", "2026-03-01");

    expect(onRangeChange).not.toHaveBeenCalled();
    expect(readFieldError("End date")).toBe("End date can’t be before the start date");

    setDate("End date", "2026-04-02");

    expect(readFieldError("End date")).toBeNull();
    expect(onRangeChange).toHaveBeenCalledExactlyOnceWith({ preset: "custom", start: "2026-03-31", end: "2026-04-02" });
  });

  it("says why when a start date after the end date is picked too", () => {
    const onRangeChange = vi.fn();
    renderPage({ onRangeChange });
    chooseRange("custom");
    setDate("End date", "2026-03-01");

    setDate("Start date", "2026-03-31");

    expect(onRangeChange).not.toHaveBeenCalled();
    expect(readFieldError("End date")).toBe("End date can’t be before the start date");
  });

  it("gives two reports on one page different sort menu ids", () => {
    const report = getSampleReport();
    act(() => {
      root.render(
        <>
          <ReportPage range={range} onRangeChange={() => undefined} report={report} onRetry={() => undefined} onExport={() => undefined} backHref="/a" />
          <ReportPage range={range} onRangeChange={() => undefined} report={report} onRetry={() => undefined} onExport={() => undefined} backHref="/b" />
        </>,
      );
    });

    const ids = [...container.querySelectorAll("[id]")].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const reference of container.querySelectorAll("[commandfor]")) {
      expect(container.querySelector(`[id="${reference.getAttribute("commandfor")}"]`)).not.toBeNull();
    }
  });
});
