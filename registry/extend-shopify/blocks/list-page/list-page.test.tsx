// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ListPage } from "./list-page";
import { PRICE_LIST_BULK_ACTIONS, PRICE_LIST_CONFIG, type PriceList } from "./price-list";

const PRICE_LIST: PriceList = {
  id: "a",
  name: "Standard wholesale",
  status: "active",
  customers: 3,
  currency: "USD",
  updatedAt: "2026-12-08",
};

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

function renderPage(props: Partial<Parameters<typeof ListPage<PriceList>>[0]> = {}): void {
  act(() => {
    root.render(
      <ListPage config={PRICE_LIST_CONFIG} rows={[PRICE_LIST]} bulkActions={PRICE_LIST_BULK_ACTIONS} {...props} />,
    );
  });
}

function findButton(text: string): HTMLElement {
  const button = [...container.querySelectorAll<HTMLElement>("s-button")].find((candidate) => candidate.textContent === text);
  if (!button) throw new Error(`No button named ${text}`);
  return button;
}

function findAllIds(): string[] {
  return [...document.querySelectorAll("[id]")].map((element) => element.id);
}

describe("ListPage rows", () => {
  it("lists the same row object twice as two rows with their own checkbox ids", () => {
    renderPage({ rows: [PRICE_LIST, PRICE_LIST] });

    const delegates = [...container.querySelectorAll("s-table-row")].map((row) => row.getAttribute("clickdelegate"));

    expect(delegates).toHaveLength(2);
    expect(new Set(delegates).size).toBe(2);
    for (const delegate of delegates) expect(container.querySelector(`[id="${delegate}"]`)).not.toBeNull();
  });

  it("selects only the row whose checkbox was ticked when two rows are the same object", () => {
    renderPage({ rows: [PRICE_LIST, PRICE_LIST] });

    const [firstCheckbox] = [...container.querySelectorAll("s-checkbox")].filter((checkbox) => checkbox.id.endsWith("-checkbox") && checkbox.id.includes("-row-"));
    act(() => {
      firstCheckbox.dispatchEvent(new Event("change"));
    });

    expect(container.textContent).toContain("1 of 2 selected");
  });
});

describe("ListPage element ids", () => {
  it("gives every element id a page holds with two lists a different value", () => {
    act(() => {
      root.render(
        <>
          <ListPage config={PRICE_LIST_CONFIG} rows={[PRICE_LIST]} bulkActions={PRICE_LIST_BULK_ACTIONS} />
          <ListPage config={PRICE_LIST_CONFIG} rows={[PRICE_LIST]} bulkActions={PRICE_LIST_BULK_ACTIONS} />
        </>,
      );
    });

    const ids = findAllIds();

    expect(ids.length).toBeGreaterThan(4);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("ListPage page actions", () => {
  it.each([
    ["Create price list", "onCreate"],
    ["Export price lists", "onExport"],
    ["Import price lists", "onImport"],
  ] as const)("calls %s's handler when the merchant clicks it", (label, handlerName) => {
    const handler = vi.fn();
    renderPage({ [handlerName]: handler });

    act(() => findButton(label).click());

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("calls onCreate from the empty state too", () => {
    const onCreate = vi.fn();
    renderPage({ rows: [], onCreate });

    const buttons = [...container.querySelectorAll<HTMLElement>('s-button[slot="primary-action"]')];
    for (const button of buttons) act(() => button.click());

    expect(onCreate).toHaveBeenCalledTimes(2);
  });
});

describe("ListPage first column", () => {
  it("links the name when a row href is given", () => {
    renderPage({ getRowHref: (row) => `/app/price-lists/${row.id}` });

    expect(container.querySelector("s-link")?.getAttribute("href")).toBe("/app/price-lists/a");
  });

  it("shows the name as plain text, not a dead link, when there is no row href", () => {
    renderPage();

    expect(container.querySelector("s-link")).toBeNull();
    expect(container.textContent).toContain("Standard wholesale");
  });
});
