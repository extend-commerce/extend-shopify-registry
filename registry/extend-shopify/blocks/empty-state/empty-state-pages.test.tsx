// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NoMatchesPage, NothingYetPage, SetupNeededPage } from "./empty-state-pages";
import { type EmptyStateResource, type UnconfiguredFeature } from "./empty-state-types";

const PRICE_LISTS: EmptyStateResource = { singular: "price list", plural: "price lists" };
const LEDGER_SYNC: UnconfiguredFeature = {
  pageHeading: "Ledger sync",
  heading: "Ledger sync isn’t set up yet",
  description: "Connect your ledger and invoices show up here",
  actionLabel: "Set up ledger sync",
};

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function emptyStateHeading(): string | null | undefined {
  return container.querySelector("s-empty-state")?.getAttribute("heading");
}

function findButton(text: string): HTMLElement | undefined {
  return [...container.querySelectorAll<HTMLElement>("s-button")].find((button) => button.textContent === text);
}

describe("NothingYetPage", () => {
  it("invites the first one, with a graphic, a subheading, Learn more beside the create action", () => {
    act(() => root.render(<NothingYetPage resource={PRICE_LISTS} learnMoreHref="https://help.example.com" onCreate={vi.fn()} />));

    expect(emptyStateHeading()).toBe("Create your first price list");
    expect(container.querySelector('s-icon[slot="graphic"]')).not.toBeNull();
    expect(container.querySelector('s-text[slot="subheading"]')?.textContent).toBe("Price lists you create show up here");
    expect(findButton("Learn more")?.getAttribute("slot")).toBe("secondary-actions");
    expect(findButton("Create price list")?.getAttribute("slot")).toBe("primary-action");
  });

  it("leaves Learn more out when the app has no help page", () => {
    act(() => root.render(<NothingYetPage resource={PRICE_LISTS} onCreate={vi.fn()} />));

    expect(findButton("Learn more")).toBeUndefined();
  });

  it("calls onCreate from the primary action", () => {
    const onCreate = vi.fn();
    act(() => root.render(<NothingYetPage resource={PRICE_LISTS} onCreate={onCreate} />));

    act(() => findButton("Create price list")?.click());

    expect(onCreate).toHaveBeenCalledTimes(1);
  });
});

describe("SetupNeededPage", () => {
  it("names the cause in the heading and the next step in the action", () => {
    const onSetUp = vi.fn();
    act(() => root.render(<SetupNeededPage feature={LEDGER_SYNC} onSetUp={onSetUp} />));

    expect(emptyStateHeading()).toBe("Ledger sync isn’t set up yet");
    expect(findButton("Set up ledger sync")?.getAttribute("slot")).toBe("primary-action");

    act(() => findButton("Set up ledger sync")?.click());

    expect(onSetUp).toHaveBeenCalledTimes(1);
  });
});

describe("NoMatchesPage", () => {
  const columns = [{ label: "Name" }, { label: "Customers", isNumeric: true }];

  it("keeps a header row for the empty state to span, and puts the empty state in the table body", () => {
    act(() => root.render(<NoMatchesPage resource={PRICE_LISTS} columns={columns} isSearchOnly={false} onClear={vi.fn()} />));

    expect(container.querySelector("s-table-body s-empty-state")).not.toBeNull();
    expect([...container.querySelectorAll("s-table-header")].map((header) => header.textContent)).toEqual(["Name", "Customers"]);
    expect(container.querySelector("s-table-header")?.getAttribute("format")).toBeNull();
    expect(container.querySelectorAll("s-table-header")[1].getAttribute("format")).toBe("numeric");
  });

  it("words filters and a search differently from nothing yet, and offers no create action", () => {
    act(() => root.render(<NoMatchesPage resource={PRICE_LISTS} columns={columns} isSearchOnly={false} onClear={vi.fn()} />));

    expect(emptyStateHeading()).toBe("No price lists match those filters");
    expect(emptyStateHeading()).not.toBe("Create your first price list");
    expect(findButton("Clear all filters")?.getAttribute("slot")).toBe("secondary-actions");
    expect(container.querySelector('[slot="primary-action"]')).toBeNull();

    act(() => root.render(<NoMatchesPage resource={PRICE_LISTS} columns={columns} isSearchOnly onClear={vi.fn()} />));

    expect(emptyStateHeading()).toBe("No price lists match that search");
    expect(findButton("Clear search")).toBeDefined();
  });

  it("keeps the merchant's search and filters above the empty state, so they can change them", () => {
    act(() =>
      root.render(
        <NoMatchesPage
          resource={PRICE_LISTS}
          columns={columns}
          isSearchOnly={false}
          filterControls={<s-chip>Status: draft</s-chip>}
          onClear={vi.fn()}
        />,
      ),
    );

    expect(container.querySelector('s-table > s-stack[slot="filters"] s-chip')?.textContent).toBe("Status: draft");
  });

  it("leaves the filters slot out when there are no controls to show", () => {
    act(() => root.render(<NoMatchesPage resource={PRICE_LISTS} columns={columns} isSearchOnly onClear={vi.fn()} />));

    expect(container.querySelector('[slot="filters"]')).toBeNull();
  });

  it("calls onClear from the one action", () => {
    const onClear = vi.fn();
    act(() => root.render(<NoMatchesPage resource={PRICE_LISTS} columns={columns} isSearchOnly={false} onClear={onClear} />));

    act(() => findButton("Clear all filters")?.click());

    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
