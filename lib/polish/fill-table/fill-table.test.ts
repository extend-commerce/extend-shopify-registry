import { describe, expect, it } from "vitest";

import { checkCopy } from "../check-copy";
import { checkDesign } from "../check-design/check-design";
import { readInstalledFiles } from "../get-template";
import { type TemplateEntry } from "../templates/catalogue";
import { REGISTERED_TEMPLATES } from "../templates/registered-templates";
import { generateColumnsFile } from "./generate-columns-file";
import { fillTable } from "./fill-table";
import { inferColumns } from "./infer-columns";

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

function readCode(report: string): string {
  return report.slice(report.indexOf("## Code"));
}

describe("fillTable", () => {
  const report = fillTable({ template: "list-page", rows: ORDERS }, ORIGIN);

  it("lists the inferred columns with their formats and alignment", () => {
    expect(report).toContain("| `createdAt` | Created at | date | start |");
    expect(report).toContain("| `customer.name` | Customer name | text | start |");
    expect(report).toContain("| `totalPrice` | Total price | money | end |");
    expect(report).toContain("| `displayFinancialStatus` | Display financial status | status | start | PAID: success, PENDING: warning |");
    expect(report).toContain("| `lineItems` | Line items | count | end |");
    expect(report).toContain("| `quantity` | Quantity | number | end |");
    expect(report).toContain("| `note` | Note | long-text | start |");
  });

  it("returns the columns file, the table code and the install command", () => {
    expect(report).toContain("#### `components/list-page-table/columns.ts`");
    expect(report).toContain('{ key: "totalPrice", label: "Total price", format: "money" },');
    expect(report).toContain("#### `components/list-page-table/list-page-table.tsx`");
    expect(report).toContain("npx shadcn@latest add @extend-shopify/list-page-table");
    expect(report).toContain("http://polish.test/gallery/list-page");
  });

  it("keeps the template's structure: s-table with listSlot headers and format on numbers and money", () => {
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

  it("passes check_design on every code file it returns", () => {
    const files = [...readInstalledFiles("list-page-table"), { target: "columns.ts", content: generateColumnsFile(inferColumns(ORDERS)) }];

    for (const file of files) {
      expect(checkDesign({ code: file.content, language: file.target.endsWith(".tsx") ? "tsx" : undefined })).toEqual([]);
    }
  });

  it("passes check_copy on the generated header labels", () => {
    const labels = inferColumns(ORDERS).map((column) => ({ text: column.label, role: "label" as const }));

    expect(checkCopy({ strings: labels })).toContain("No problems found");
  });

  it("hides the currency column that shows after an amount, and says so", () => {
    const text = fillTable({ template: "list-page", rows: [{ name: "A", price: 10, currency: "USD" }] }, ORIGIN);

    expect(text).toContain("| `currency` | Currency | text | start | hidden, it shows after the amount in `price` |");
    expect(text).toContain('currencyKey: "currency"');
    expect(readCode(text)).not.toContain('key: "currency"');
  });

  it("warns when more than 8 columns are shown", () => {
    const wideRow = Object.fromEntries(Array.from({ length: 9 }, (_, index) => [`field${index}`, "x"]));

    expect(fillTable({ template: "list-page", rows: [wideRow] }, ORIGIN)).toContain("TAB-05");
  });

  it("applies column overrides to the returned code", () => {
    const text = fillTable(
      { template: "list-page", rows: ORDERS, columns: [{ key: "id", isHidden: true }, { key: "name", label: "Order" }] },
      ORIGIN,
    );

    expect(text).toContain('{ key: "name", label: "Order", format: "text" },');
    expect(readCode(text)).not.toContain('key: "id"');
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
    expect(() => fillTable({ template: "nope", rows: ORDERS }, ORIGIN)).toThrow('Unknown template "nope". Available templates: list-page.');
  });

  it("says a template does not take custom columns, and which ones do", () => {
    const [listPage] = REGISTERED_TEMPLATES;
    const settingsPage: TemplateEntry = { ...listPage, name: "settings-page", tableCodeSource: undefined };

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
