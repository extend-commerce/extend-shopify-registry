import { describe, expect, it } from "vitest";

import { checkCopy } from "../check-copy";
import { checkDesign } from "../check-design/check-design";
import { readInstalledFiles } from "../get-template";
import { type TemplateEntry } from "../templates/catalogue";
import { REGISTERED_TEMPLATES } from "../templates/registered-templates";
import { generateConfigFile } from "./generate-config-file";
import { DEFAULT_RESOURCE, deriveListPageConfig } from "./derive-list-page-config";
import { fillTable } from "./fill-table";
import { inferColumns, toTableColumn } from "./infer-columns";

const ORIGIN = "http://polish.test";

const ORDERS = [
  {
    id: "gid://shopify/Order/1",
    name: "#1001",
    createdAt: "2024-12-11T10:30:00Z",
    customer: { name: "Ada Lovelace", email: "ada@example.com" },
    totalPrice: { amount: "1234.50", currencyCode: "USD" },
    displayFinancialStatus: "PAID",
    lineItems: [{ title: "Hat" }, { title: "Scarf" }],
    quantity: 3,
    note: null,
  },
  {
    id: "gid://shopify/Order/2",
    name: "#1002",
    createdAt: "2024-12-09T08:00:00Z",
    customer: { name: "Grace Hopper", email: "grace@example.com" },
    totalPrice: { amount: "80.00", currencyCode: "CAD" },
    displayFinancialStatus: "PENDING",
    lineItems: [{ title: "Hat" }],
    quantity: 1,
    note: "Leave at the door. Ring the bell twice, then wait. The dog is friendly but loud, and the gate sticks.",
  },
];

const ORDER_RESOURCE = { singular: "order", plural: "orders" };

function readCode(report: string): string {
  return report.slice(report.indexOf("## Code"));
}

describe("fillTable", () => {
  const report = fillTable({ template: "list-page", rows: ORDERS, resource: ORDER_RESOURCE }, ORIGIN);

  it("lists the inferred columns with their formats and alignment", () => {
    expect(report).toContain("| `createdAt` | Created at | date | start |");
    expect(report).toContain("| `customer.name` | Customer name | text | start |");
    expect(report).toContain("| `totalPrice` | Total price | money | end |");
    expect(report).toContain("| `displayFinancialStatus` | Display financial status | status | start | PAID: success, PENDING: warning |");
    expect(report).toContain("| `lineItems` | Line items | count | end |");
    expect(report).toContain("| `quantity` | Quantity | number | end |");
    expect(report).toContain("| `note` | Note | long-text | start |");
  });

  it("lists the controls it built from the columns", () => {
    expect(report).toContain("Search covers: ID, Name, Customer name, Customer email, Note.");
    expect(report).toContain("- Display financial status (status, reads `displayFinancialStatus`)");
    expect(report).toContain("- Currency (currency, reads `totalPrice.currencyCode`)");
    expect(report).toContain("- Created at, newest first (the default)");
    expect(report).toContain("- Total price, high to low");
  });

  it("returns the whole list page: the page, its cells, controls, query and the generated config", () => {
    for (const target of [
      "list-page-config.ts",
      "list-page.tsx",
      "list-page-cells.tsx",
      "list-page-controls.tsx",
      "list-page-query.ts",
      "use-list-page-query.ts",
      "list-page-types.ts",
      "table-columns.ts",
      "format-cell-value.ts",
    ]) {
      expect(report).toContain(`#### \`components/list-page/${target}\``);
    }
    expect(report).toContain("export function ListPage<Row extends TableRow>(");
    expect(report).toContain("npx shadcn@latest add @extend-shopify/list-page");
    expect(report).toContain("http://polish.test/gallery/list-page");
  });

  it("leaves out the price list sample, which is not the agent's resource", () => {
    expect(report).not.toContain("components/list-page/price-list.ts");
    expect(report).not.toContain("PRICE_LIST_CONFIG");
  });

  it("writes the resource into the generated config", () => {
    expect(report).toContain('resource: { singular: "order", plural: "orders" },');
    expect(report).toContain('{ key: "totalPrice", label: "Total price", format: "money" },');
  });

  it("keeps the template's structure: s-table with listSlot headers, and the header formats of numbers and money", () => {
    const code = readCode(report);

    expect(code).toContain("<s-table-header-row>");
    expect(code).toContain("listSlot={getListSlot(columns, index)}");
    expect(code).toContain("format={getHeaderFormat(column.format)}");
    expect(code).toContain('"numeric"');
    expect(code).toContain('"currency"');
  });

  it("shows the imports as the app gets them after shadcn add", () => {
    expect(report).toContain('from "@/hooks/use-wc"');
    expect(report).not.toContain("@/registry/extend-shopify");
  });

  it("says when no resource name was given and what it used instead", () => {
    const unnamed = fillTable({ template: "list-page", rows: ORDERS }, ORIGIN);

    expect(unnamed).toContain('Resource: no name was given, so the page says "item" and "items"');
    expect(unnamed).toContain('resource: { singular: "item", plural: "items" },');
  });

  it("hides the currency column that shows after an amount, and says so", () => {
    const text = fillTable({ template: "list-page", rows: [{ name: "A", price: 10, currency: "USD" }] }, ORIGIN);

    expect(text).toContain("| `currency` | Currency | text | start | hidden, it shows after the amount in `price` |");
    expect(text).toContain('currencyKey: "currency"');
    expect(readCode(text)).not.toContain('key: "currency", label: "Currency", format');
  });

  it("warns when more than 8 columns are shown", () => {
    const wideRow = Object.fromEntries(Array.from({ length: 9 }, (_, index) => [`field${index}`, "x"]));

    expect(fillTable({ template: "list-page", rows: [wideRow] }, ORIGIN)).toContain("TAB-05");
  });

  it("applies column overrides to the returned code and to the controls", () => {
    const text = fillTable(
      {
        template: "list-page",
        rows: ORDERS,
        columns: [{ key: "id", isHidden: true }, { key: "name", label: "Order" }, { key: "displayFinancialStatus", format: "text" }],
      },
      ORIGIN,
    );

    expect(text).toContain('{ key: "name", label: "Order", format: "text" },');
    expect(readCode(text)).not.toContain('key: "id"');
    expect(text).not.toContain("(status, reads `displayFinancialStatus`)");
  });
});

describe("the page fill_table returns passes the checks", () => {
  const config = deriveListPageConfig({
    columns: inferColumns(ORDERS).filter((column) => !column.isHidden).map(toTableColumn),
    rows: ORDERS,
    resource: ORDER_RESOURCE,
  });

  it("passes check_design on every code file it returns", () => {
    const files = [
      ...readInstalledFiles("list-page").filter((file) => file.target !== "components/list-page/price-list.ts"),
      { target: "list-page-config.ts", content: generateConfigFile(config) },
    ];

    for (const file of files) {
      const language = file.target.endsWith(".tsx") ? "tsx" : undefined;
      expect(checkDesign({ code: file.content, language }), file.target).toEqual([]);
    }
  });

  it("passes check_copy on the generated labels, filter names and sort options", () => {
    const strings = [
      ...config.columns.map((column) => ({ text: column.label, role: "label" as const })),
      ...config.filters.map((filter) => ({ text: filter.label, role: "label" as const })),
      ...config.sorts.map((option) => ({ text: option.label, role: "label" as const })),
    ];

    expect(checkCopy({ strings })).toContain("No problems found");
  });

  it("falls back to the default resource when none is given", () => {
    expect(DEFAULT_RESOURCE.plural).toBe("items");
  });
});

describe("fillTable errors", () => {
  it("rejects more than 1,000 rows with a clear message", () => {
    const rows = Array.from({ length: 1001 }, (_, index) => ({ index }));

    expect(() => fillTable({ template: "list-page", rows }, ORIGIN)).toThrow(
      "The list has 1,001 rows. The most Polish reads is 1,000.",
    );
  });

  it("accepts exactly 1,000 rows", () => {
    const rows = Array.from({ length: 1000 }, (_, index) => ({ index }));

    expect(fillTable({ template: "list-page", rows }, ORIGIN)).toContain("Read 1000 rows.");
  });

  it("rejects rows that are not a list of objects", () => {
    expect(() => fillTable({ template: "list-page", rows: "nope" }, ORIGIN)).toThrow("not a list of objects");
    expect(() => fillTable({ template: "list-page", rows: [] }, ORIGIN)).toThrow("The list is empty");
  });

  it("rejects an unknown template and names the ones that exist", () => {
    expect(() => fillTable({ template: "nope", rows: ORDERS }, ORIGIN)).toThrow('Unknown template "nope". Available templates: list-page, detail-page, settings-page, empty-state, onboarding, home-page, create-page, import-page, report-page, pos-smart-grid-tile, pos-action-menu-item, pos-detail-block, pos-form-modal, pos-list-select, pos-cart-line-action, pos-order-items-action.');
  });

  it("says a template does not take custom columns, and which ones do", () => {
    const [listPage] = REGISTERED_TEMPLATES;
    const settingsPage: TemplateEntry = { ...listPage, name: "settings-page", fillTable: undefined };

    expect(() => fillTable({ template: "settings-page", rows: ORDERS }, ORIGIN, [listPage, settingsPage])).toThrow(
      'The "settings-page" template does not take custom columns. fill_table works with: list-page.',
    );
  });

  it("rejects rows without fields", () => {
    expect(() => fillTable({ template: "list-page", rows: [{}, {}] }, ORIGIN)).toThrow("no fields");
  });

  it("rejects an override for a column that does not exist", () => {
    expect(() => fillTable({ template: "list-page", rows: ORDERS, columns: [{ key: "nope", label: "X" }] }, ORIGIN)).toThrow("not a column");
  });

  it("rejects hiding every column", () => {
    expect(() => fillTable({ template: "list-page", rows: [{ a: 1 }], columns: [{ key: "a", isHidden: true }] }, ORIGIN)).toThrow(
      "Every column is hidden",
    );
  });
});

describe("fillTable with keys and values that look like markdown", () => {
  const rows = [
    { "a|b": "one", "line\nbreak": "two", status: "ok|fine" },
    { "a|b": "three", "line\nbreak": "four", status: "ok|fine" },
  ];

  function readColumnRows(report: string): string[] {
    const table = report.slice(report.indexOf("| Key |"), report.indexOf("Change a label"));
    return table.split("\n").filter((line) => line.startsWith("|"));
  }

  it("keeps every column on one table line with the same number of cells", () => {
    const lines = readColumnRows(fillTable({ template: "list-page", rows }, ORIGIN));

    expect(lines).toHaveLength(5);
    for (const line of lines) expect(line.split(/(?<!\\)\|/).length).toBe(7);
  });

  it("escapes a pipe in a key, a label and a note", () => {
    const report = fillTable({ template: "list-page", rows }, ORIGIN);

    expect(report).toContain("| `a\\|b` | A\\|b |");
    expect(report).toContain("ok\\|fine");
  });

  it("turns a line break in a key into a space", () => {
    const report = fillTable({ template: "list-page", rows }, ORIGIN);

    expect(report).toContain("| `line break` |");
  });
});
