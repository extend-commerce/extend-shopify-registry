import { describe, expect, it } from "vitest";

import { buildBreakdownCsv, listColumnTotals, sortBreakdownRows, sumNumericColumn } from "./breakdown";
import { getSampleReport, REPORT_COLUMNS, REPORT_SORTS } from "./price-list-report";
import { describeMetricChange } from "./metric-change";

describe("the sample report", () => {
  const report = getSampleReport();
  const rows = report.rows ?? [];

  it("has 12 price lists and 48 customers, matching the metric cards", () => {
    const customers = report.columns.find((column) => column.key === "customers");

    expect(report.metrics.find((metric) => metric.id === "price-lists")?.value).toBe(12);
    expect(rows).toHaveLength(12);
    expect(customers && sumNumericColumn(rows, customers)).toBe(48);
    expect(report.metrics.find((metric) => metric.id === "customers")?.value).toBe(48);
  });

  it("badges the sample changes as 4% and only the customers drop is critical", () => {
    const [priceLists, customers] = report.metrics;

    expect(describeMetricChange(priceLists)).toEqual({ text: "4%", tone: "success", icon: "arrow-up" });
    expect(describeMetricChange(customers)).toEqual({ text: "4%", tone: "critical", icon: "arrow-down" });
  });
});

describe("sortBreakdownRows", () => {
  const rows = getSampleReport().rows ?? [];

  it("sorts by the chosen column and keeps the original order when values tie", () => {
    const byOrders = sortBreakdownRows(rows, REPORT_COLUMNS, REPORT_SORTS, "orders-asc");

    expect(byOrders[0]?.name).toBe("Marketplace pricing");
    expect(byOrders.at(-1)?.name).toBe("Standard wholesale");
  });

  it("sorts names from A to Z", () => {
    const byName = sortBreakdownRows(rows, REPORT_COLUMNS, REPORT_SORTS, "name-asc");

    expect(byName[0]?.name).toBe("Clearance pricing");
    expect(byName.at(-1)?.name).toBe("Summer retail");
  });
});

describe("buildBreakdownCsv", () => {
  it("includes every row and a totals line that matches the column sums", () => {
    const rows = getSampleReport().rows ?? [];
    const csv = buildBreakdownCsv(REPORT_COLUMNS, rows);
    const lines = csv.split("\n");

    expect(lines[0]).toBe("Price list,Customers,Orders");
    expect(lines).toHaveLength(rows.length + 2);
    expect(lines.at(-1)).toBe("Total,48,66");
    expect(listColumnTotals(REPORT_COLUMNS, rows).map((total) => total.value)).toEqual(["48", "66"]);
  });

  it("quotes a name that contains a comma", () => {
    const csv = buildBreakdownCsv(REPORT_COLUMNS, [{ id: "a", name: "North, wholesale", customers: 1, orders: 2 }]);

    expect(csv).toContain('"North, wholesale"');
  });
});
