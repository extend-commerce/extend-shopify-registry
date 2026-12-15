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

  it("keeps a text cell that starts with a formula character from running as a formula", () => {
    const rows = [
      { id: "a", name: "=SUM(A1:A9)", customers: 1, orders: 1 },
      { id: "b", name: "+1 wholesale", customers: 1, orders: 1 },
      { id: "c", name: "-5% sale", customers: 1, orders: 1 },
      { id: "d", name: "@home", customers: 1, orders: 1 },
      { id: "e", name: "\tTabbed", customers: 1, orders: 1 },
      { id: "f", name: "\rReturned", customers: 1, orders: 1 },
    ];
    const lines = buildBreakdownCsv(REPORT_COLUMNS, rows).split("\n");

    expect(lines[1]).toBe("'=SUM(A1:A9),1,1");
    expect(lines[2]).toBe("'+1 wholesale,1,1");
    expect(lines[3]).toBe("'-5% sale,1,1");
    expect(lines[4]).toBe("'@home,1,1");
    expect(lines[5]).toBe("'\tTabbed,1,1");
    expect(lines[6]).toBe('"\'\rReturned",1,1');
  });

  it("escapes a header that starts with a formula character", () => {
    const columns = [{ key: "name", label: "=Price list", format: "text" as const }];

    expect(buildBreakdownCsv(columns, []).split("\n")[0]).toBe("'=Price list");
  });

  it("leaves a negative number as a number", () => {
    const rows = [{ id: "a", name: "Refunds", customers: -3, orders: -12 }];

    expect(buildBreakdownCsv(REPORT_COLUMNS, rows).split("\n")[1]).toBe("Refunds,-3,-12");
  });

  it("writes numbers raw, with no thousands separator, in the rows and in the totals line", () => {
    const rows = [
      { id: "a", name: "Large", customers: 1_000_000, orders: 2_500 },
      { id: "b", name: "Small", customers: 2, orders: 1 },
    ];
    const lines = buildBreakdownCsv(REPORT_COLUMNS, rows).split("\n");

    expect(lines[1]).toBe("Large,1000000,2500");
    expect(lines.at(-1)).toBe("Total,1000002,2501");
  });

  it("leaves a negative total as a number", () => {
    const rows = [{ id: "a", name: "Refunds", customers: -3, orders: -12 }];

    expect(buildBreakdownCsv(REPORT_COLUMNS, rows).split("\n").at(-1)).toBe("Total,-3,-12");
  });

  it("writes a date as YYYY-MM-DD, and money as its plain amount", () => {
    const columns = [
      { key: "name", label: "Price list", format: "text" as const },
      { key: "updatedAt", label: "Updated", format: "date" as const },
      { key: "value", label: "Value", format: "money" as const, currencyKey: "currency" },
    ];
    const rows = [{ id: "a", name: "Standard", updatedAt: "2026-12-08", value: "1250.5", currency: "USD" }];

    expect(buildBreakdownCsv(columns, rows).split("\n")[1]).toBe("Standard,2026-12-08,1250.5");
  });

  it("quotes a field that contains a carriage return", () => {
    const csv = buildBreakdownCsv(REPORT_COLUMNS, [{ id: "a", name: "Line one\rLine two", customers: 1, orders: 1 }]);

    expect(csv).toContain('"Line one\rLine two"');
  });

  it("quotes a name that contains a comma", () => {
    const csv = buildBreakdownCsv(REPORT_COLUMNS, [{ id: "a", name: "North, wholesale", customers: 1, orders: 2 }]);

    expect(csv).toContain('"North, wholesale"');
  });
});
