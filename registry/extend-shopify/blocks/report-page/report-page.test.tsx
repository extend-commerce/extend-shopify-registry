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
      <ReportPage range={range} onRangeChange={() => undefined} report={getSampleReport()} backHref="/home" {...props} />,
    );
  });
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
    expect(container.textContent).toContain("Customers 48");
    expect(container.textContent).toContain("Orders 66");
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

    expect(container.querySelector("s-empty-state")?.getAttribute("heading")).toBe("No price lists in the last 30 days");
    expect(container.textContent).toContain("Try a longer range");
    clickButton("Show the last 90 days");
    expect(onRangeChange).toHaveBeenCalledWith({ preset: "90" });

    renderPage({ report, range: { preset: "90" } });
    expect(container.textContent).not.toContain("Show the last 90 days");
  });

  it("offers Retry when the whole report failed", () => {
    const onRetry = vi.fn();
    renderPage({ report: null, onRetry });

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

  it("gives two reports on one page different sort menu ids", () => {
    const report = getSampleReport();
    act(() => {
      root.render(
        <>
          <ReportPage range={range} onRangeChange={() => undefined} report={report} backHref="/a" />
          <ReportPage range={range} onRangeChange={() => undefined} report={report} backHref="/b" />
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
