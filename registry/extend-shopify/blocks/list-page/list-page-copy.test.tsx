// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { checkCopy } from "@/lib/polish/check-copy";
import { deriveListPageConfig } from "@/lib/polish/fill-table/derive-list-page-config";
import { inferColumns, toTableColumn } from "@/lib/polish/fill-table/infer-columns";
import { type CopyRole, type CopyString } from "@/lib/polish/copy-check/types";

import { ListPage } from "./list-page";
import { type BulkAction, type ListPageConfig } from "./list-page-types";
import { createDefaultQuery, type ListQuery } from "./list-page-query";
import { PRICE_LIST_BULK_ACTIONS, PRICE_LIST_CONFIG } from "./price-list";
import { type TableRow } from "./table-columns";

const ORDERS: TableRow[] = [
  {
    id: "1",
    name: "#1001",
    createdAt: "2024-12-11T10:30:00Z",
    customer: { name: "Ada Lovelace" },
    totalPrice: { amount: "1234.50", currencyCode: "USD" },
    status: "PAID",
    items: [{ sku: "a" }],
  },
  {
    id: "2",
    name: "#1002",
    createdAt: "2024-12-09",
    customer: { name: "Grace Hopper" },
    totalPrice: { amount: "80.00", currencyCode: "CAD" },
    status: "PENDING",
    items: [],
  },
];

const ORDER_CONFIG = deriveListPageConfig({
  columns: inferColumns(ORDERS).filter((column) => !column.isHidden).map(toTableColumn),
  rows: ORDERS,
  resource: { singular: "order", plural: "orders" },
});

const ORDER_ACTIONS: BulkAction[] = [{ id: "delete", label: "Delete", isDestructive: true }];

const ATTRIBUTE_ROLES: Record<string, CopyRole> = {
  heading: "heading",
  placeholder: "placeholder",
  label: "label",
  accessibilitylabel: "label",
};

// A filter button opens a popover and is named for what it filters, so it is a label, not a verb button.
function readRole(element: Element, filterLabels: readonly string[]): CopyRole {
  const text = element.textContent?.trim() ?? "";
  if (element.localName === "s-button" && !filterLabels.includes(text)) return "button";
  if (element.localName === "s-link") return "button";
  if (element.getAttribute("slot") === "subheading") return "empty state";
  if (element.localName === "s-text") return "body";
  return "label";
}

// Everything a merchant can read: text, and the attributes that become text.
function collectVisibleCopy(container: Element, filterLabels: readonly string[]): CopyString[] {
  const found = new Map<string, CopyString>();
  for (const element of container.querySelectorAll("*")) {
    for (const [attribute, role] of Object.entries(ATTRIBUTE_ROLES)) {
      const value = element.getAttribute(attribute);
      if (value) found.set(`${role}:${value}`, { text: value, role });
    }
    const ownText = [...element.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent?.trim() ?? "")
      .join(" ")
      .trim();
    const role = readRole(element, filterLabels);
    if (ownText) found.set(`${role}:${ownText}`, { text: ownText, role });
  }
  return [...found.values()].filter((copy) => !copy.text.startsWith("Select ") || copy.text.startsWith("Select all"));
}

describe.each([
  ["a page generated for orders", ORDER_CONFIG, ORDERS, ORDER_ACTIONS],
  ["the price list sample", PRICE_LIST_CONFIG, [] as TableRow[], PRICE_LIST_BULK_ACTIONS],
] as const)("the copy of %s", (_name, config, rows, actions) => {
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

  const filterLabels = config.filters.map((filter) => filter.label);
  let renderCount = 0;

  // A new key each time, so every state starts from its own initial query.
  function render(props: { rows: TableRow[]; isLoading?: boolean; initialQuery?: ListQuery }): CopyString[] {
    renderCount += 1;
    act(() => {
      root.render(
        <ListPage
          key={renderCount}
          config={config as ListPageConfig}
          bulkActions={[...actions]}
          learnMoreHref="https://help.shopify.com"
          {...props}
        />,
      );
    });
    return collectVisibleCopy(container, filterLabels);
  }

  const dataRows = rows.length > 0 ? [...rows] : [{ id: "1", name: "Standard wholesale", status: "active", customers: 3, currency: "USD", updatedAt: "2026-12-08" }];
  const query = createDefaultQuery(config as ListPageConfig);
  const statusFilter = config.filters.find((filter) => filter.kind === "status");

  it("passes check_copy in every state, with the resource's own name in it", () => {
    const strings: CopyString[] = [
      ...render({ rows: dataRows }),
      ...render({ rows: [], isLoading: true }),
      ...render({ rows: [] }),
      ...render({ rows: dataRows, initialQuery: { ...query, search: "zzz" } }),
      ...(statusFilter
        ? render({ rows: dataRows, initialQuery: { ...query, filters: { [statusFilter.key]: [Object.keys(config.columns.find((column) => column.key === statusFilter.key)?.statusTones ?? {})[0]] } } })
        : []),
    ];
    render({ rows: dataRows });
    const rowCheckbox = [...container.querySelectorAll("s-checkbox")].find((checkbox) => checkbox.id.endsWith("-checkbox"));
    act(() => {
      rowCheckbox?.dispatchEvent(new Event("change"));
    });
    strings.push(...collectVisibleCopy(container, filterLabels));

    const unique = [...new Map(strings.map((copy) => [`${copy.role}:${copy.text}`, copy])).values()];
    const isKeptException = (copy: CopyString): boolean => copy.role === "empty state" || copy.text === "This can’t be undone.";
    const subheadings = unique.filter(isKeptException);
    const everythingElse = unique.filter((copy) => !isKeptException(copy));

    expect(checkCopy({ strings: everythingElse }), everythingElse.map((copy) => copy.text).join(" | ")).toContain("No problems found");
    // Empty state subheadings and the delete confirmation keep the period of a single sentence, as Shopify's own
    // examples do (WRD-22). The template lists this as a kept exception to GRM-07. Nothing else may be wrong with them.
    const subheadingProblems = checkCopy({ strings: subheadings }).match(/^- [A-Z]{3}-\d{2}/gm) ?? [];
    expect(new Set(subheadingProblems)).toEqual(new Set(subheadingProblems.length > 0 ? ["- GRM-07"] : []));
    expect(unique.some((copy) => copy.text.includes(`Create ${config.resource.singular}`))).toBe(true);
    expect(unique.some((copy) => copy.text === `Search ${config.resource.plural}`)).toBe(true);
    expect(unique.some((copy) => copy.text === `Loading ${config.resource.plural}`)).toBe(true);
    expect(unique.some((copy) => copy.text === `No ${config.resource.plural} match that search`)).toBe(true);
    expect(unique.some((copy) => copy.text.startsWith("Delete 1 "))).toBe(true);
  });
});
