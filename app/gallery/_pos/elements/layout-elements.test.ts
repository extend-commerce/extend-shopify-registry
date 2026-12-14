// @vitest-environment jsdom
import { posListTemplate } from "@shopify/ui-extensions/point-of-sale";
import { h, render } from "preact";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { definePosElements, POS_ELEMENT_CLASSES } from "./define-pos-elements";
import { PAGE_CLOSE_EVENT } from "./command-target";
import { SPageElement } from "./layout-container-elements";
import { isNearEnd, SPosListElement } from "./layout-pos-list-element";
import { STabElement, STabsElement } from "./layout-tabs-elements";
import { POS_LOOK_TOKENS } from "../look/pos-look-tokens";
import { PosElement } from "./pos-element";

const LAYOUT_TAGS = [
  "s-box",
  "s-divider",
  "s-empty-state",
  "s-heading",
  "s-page",
  "s-pos-block",
  "s-pos-list",
  "s-scroll-box",
  "s-section",
  "s-stack",
  "s-tab",
  "s-tab-list",
  "s-tab-panel",
  "s-tabs",
  "s-text",
];

beforeAll(() => definePosElements());

afterEach(() => {
  document.body.replaceChildren();
});

async function mount<T extends PosElement>(tag: string, setUp: (element: T) => void = () => {}, parent: HTMLElement = document.body): Promise<T> {
  const element = document.createElement(tag) as T;
  setUp(element);
  parent.append(element);
  await element.updateComplete;
  return element;
}

function readHostStyle(element: PosElement): string {
  return element.shadowRoot?.querySelectorAll("style")[1]?.textContent ?? "";
}

function readShadowText(element: PosElement, selector: string): string | undefined {
  return element.shadowRoot?.querySelector(selector)?.textContent ?? undefined;
}

function createSlotted(tag: string, slot: string, text: string): HTMLElement {
  const element = document.createElement(tag);
  element.slot = slot;
  element.textContent = text;
  return element;
}

describe("the layout elements", () => {
  it("defines every tag once, each with a shadow root, and includes the 15 layout tags", () => {
    const tags = POS_ELEMENT_CLASSES.map((elementClass) => elementClass.spec.tag);
    expect(new Set(tags).size).toBe(tags.length);
    expect(LAYOUT_TAGS.every((tag) => tags.includes(tag))).toBe(true);
    expect(tags.every((tag) => customElements.get(tag) !== undefined)).toBe(true);
    expect(tags.every((tag) => document.createElement(tag).shadowRoot !== null)).toBe(true);
  });

  it("defines nothing twice when the definer runs again", () => {
    expect(() => definePosElements()).not.toThrow();
  });
});

describe("s-box and s-scroll-box", () => {
  it("turns padding and size properties into CSS from the look tokens", async () => {
    const box = await mount("s-box", (element) => Object.assign(element, { padding: "large none", inlineSize: "50%" }));
    const style = readHostStyle(box);
    expect(style).toContain("inline-size: 50%");
    expect(style).toContain("padding-block-start: var(--pos-space-large)");
    expect(style).toContain("padding-inline-start: 0");
  });

  it("marks host declarations important so the page's own reset cannot undo them", async () => {
    const box = await mount("s-box", (element) => Object.assign(element, { padding: "base" }));
    expect(readHostStyle(box)).toMatch(/padding-block-start: var\(--pos-space-base\) !important/);
  });

  it("reads camelCase attributes whatever their case, as Shopify's HTML examples write them", async () => {
    const box = await mount("s-box", (element) => element.setAttribute("paddingBlock", "base"));
    expect(readHostStyle(box)).toContain("padding-block-start: var(--pos-space-base)");
    expect(Reflect.get(box, "paddingBlock")).toBe("base");
  });

  it("throws on a value the types do not allow, as POS replaces such an extension with an error", () => {
    const box = document.createElement("s-box");
    expect(() => Reflect.set(box, "padding", "enormous")).toThrow(RangeError);
  });

  it("keeps the native id", async () => {
    const box = await mount("s-box", (element) => {
      element.id = "wrapper";
    });
    expect(document.getElementById("wrapper")).toBe(box);
  });

  it("shows a scroll box without a scrollbar and with the same sizing", async () => {
    const scrollBox = await mount("s-scroll-box", (element) => Object.assign(element, { maxBlockSize: "200px" }));
    expect(readHostStyle(scrollBox)).toContain("max-block-size: 200px");
    expect(scrollBox.shadowRoot?.textContent).toContain("scrollbar-width: none");
  });

  it("clips and scrolls a scroll box only once its content is bigger than it is, so a card that fits keeps its shadow", async () => {
    const scrollBox = await mount("s-scroll-box");
    expect(scrollBox.hasAttribute("data-scrolls")).toBe(false);
    Object.defineProperty(scrollBox, "scrollHeight", { configurable: true, value: 300 });
    Object.defineProperty(scrollBox, "clientHeight", { configurable: true, value: 200 });
    scrollBox.shadowRoot?.querySelector("slot")?.dispatchEvent(new Event("slotchange"));
    expect(scrollBox.hasAttribute("data-scrolls")).toBe(true);
    Object.defineProperty(scrollBox, "clientHeight", { configurable: true, value: 300 });
    scrollBox.shadowRoot?.querySelector("slot")?.dispatchEvent(new Event("slotchange"));
    expect(scrollBox.hasAttribute("data-scrolls")).toBe(false);
  });
});

describe("s-stack", () => {
  it("stacks children in a column by default and in a wrapping row for inline", async () => {
    const column = await mount("s-stack");
    const row = await mount("s-stack", (element) => Object.assign(element, { direction: "inline" }));
    expect(readHostStyle(column)).toContain("flex-direction: column");
    expect(readHostStyle(row)).toContain("flex-direction: row");
    expect(readHostStyle(row)).toContain("flex-wrap: wrap");
  });

  it("reads a gap pair as inline then block, and lets columnGap and rowGap override it", async () => {
    const pair = await mount("s-stack", (element) => Object.assign(element, { gap: "large-100 small" }));
    expect(readHostStyle(pair)).toContain("column-gap: var(--pos-space-large-100)");
    expect(readHostStyle(pair)).toContain("row-gap: var(--pos-space-small)");
    const overridden = await mount("s-stack", (element) => Object.assign(element, { gap: "base", rowGap: "none" }));
    expect(readHostStyle(overridden)).toContain("column-gap: var(--pos-space-base)");
    expect(readHostStyle(overridden)).toContain("row-gap: 0");
  });

  it("passes alignment keywords to CSS", async () => {
    const stack = await mount("s-stack", (element) => Object.assign(element, { alignItems: "safe center", justifyContent: "space-between" }));
    expect(readHostStyle(stack)).toContain("align-items: safe center");
    expect(readHostStyle(stack)).toContain("justify-content: space-between");
  });
});

describe("s-divider", () => {
  it("draws a horizontal line by default and a vertical one for the block direction", async () => {
    const horizontal = await mount("s-divider");
    const vertical = await mount("s-divider", (element) => Object.assign(element, { direction: "block" }));
    expect(readHostStyle(horizontal)).toContain("block-size: var(--pos-size-divider)");
    expect(readHostStyle(vertical)).toContain("inline-size: var(--pos-size-divider)");
    expect(readHostStyle(vertical)).toContain("align-self: stretch");
  });
});

describe("s-text", () => {
  it("styles type, colour and tone from the look tokens", async () => {
    const small = await mount("s-text", (element) => Object.assign(element, { type: "small", color: "subdued" }));
    expect(readHostStyle(small)).toContain("font-size: var(--pos-font-size-small)");
    expect(readHostStyle(small)).toContain("color: var(--pos-color-text-subdued)");
    const critical = await mount("s-text", (element) => Object.assign(element, { type: "strong", tone: "critical" }));
    expect(readHostStyle(critical)).toContain("font-weight: var(--pos-font-weight-strong)");
    expect(readHostStyle(critical)).toContain("color: var(--pos-color-critical-text)");
  });
});

describe("s-heading", () => {
  it("is level 2 at the top and one level lower inside each section, down to level 4", async () => {
    document.body.innerHTML = `<s-heading id="a">A</s-heading><s-section><s-heading id="b">B</s-heading><s-section><s-heading id="c">C</s-heading><s-section><s-heading id="d">D</s-heading></s-section></s-section></s-section>`;
    const levels = ["a", "b", "c", "d"].map((id) => document.getElementById(id)?.getAttribute("aria-level"));
    expect(levels).toEqual(["2", "3", "4", "4"]);
    const heading = document.getElementById("b") as PosElement;
    await heading.updateComplete;
    expect(readHostStyle(heading)).toContain("font-size: var(--pos-font-size-heading-3)");
  });
});

describe("s-section", () => {
  it("shows its heading and its secondary-actions slot, and hides the header when it has neither", async () => {
    const section = await mount("s-section", (element) => {
      Object.assign(element, { heading: "Select product category" });
      element.append(createSlotted("s-button", "secondary-actions", "Edit"));
    });
    expect(readShadowText(section, ".title")).toBe("Select product category");
    expect(section.shadowRoot?.querySelector<HTMLSlotElement>("slot[name=secondary-actions]")?.assignedElements()).toHaveLength(1);
    const bare = await mount("s-section");
    expect(bare.shadowRoot?.querySelector<HTMLElement>(".header")?.hidden).toBe(true);
  });

  it("draws a section inside another section flat, and a section without a header flat", async () => {
    document.body.innerHTML = `<s-section id="outer" heading="Outer"><s-section id="inner" heading="Inner"></s-section></s-section><s-section id="bare"></s-section>`;
    await Promise.all(["outer", "inner", "bare"].map((id) => (document.getElementById(id) as PosElement).updateComplete));
    const isFlat = (id: string): boolean | undefined => document.getElementById(id)?.hasAttribute("data-flat");
    expect([isFlat("outer"), isFlat("inner"), isFlat("bare")]).toEqual([false, true, true]);
  });
});

describe("s-page", () => {
  it("shows heading, subheading and the secondary-actions and aside slots", async () => {
    const page = await mount("s-page", (element) => {
      Object.assign(element, { heading: "Loyalty", subheading: "Jane Doe" });
      element.append(createSlotted("s-button", "secondary-actions", "Save"), createSlotted("s-box", "aside", "Side"));
    });
    expect(readShadowText(page, ".title")).toBe("Loyalty");
    expect(readShadowText(page, ".subtitle")).toBe("Jane Doe");
    expect(page.shadowRoot?.querySelector<HTMLSlotElement>("slot[name=secondary-actions]")?.assignedElements()).toHaveLength(1);
    expect(page.shadowRoot?.querySelector<HTMLElement>(".aside")?.hidden).toBe(false);
  });

  it("hides the subheading and the aside when they are not given", async () => {
    const page = await mount("s-page", (element) => Object.assign(element, { heading: "Loyalty" }));
    expect(page.shadowRoot?.querySelector<HTMLElement>(".subtitle")?.hidden).toBe(true);
    expect(page.shadowRoot?.querySelector<HTMLElement>(".aside")?.hidden).toBe(true);
  });

  it("pads its content by the 16 points that Shopify's screens leave at the edges, on every side", () => {
    expect(POS_LOOK_TOKENS["size.page-content-padding"].value).toBe(16);
    expect(SPageElement.styles).toMatch(/\.content \{[^}]*padding: var\(--pos-size-page-content-padding\)/);
    expect(SPageElement.styles).not.toMatch(/\.main \{[^}]*padding/);
  });

  it("puts the aside in a column half as wide as the content, with a gap, when it has one", async () => {
    const withAside = await mount("s-page", (element) => element.append(createSlotted("s-box", "aside", "Side")));
    const without = await mount("s-page");
    expect(withAside.hasAttribute("data-has-aside")).toBe(true);
    expect(without.hasAttribute("data-has-aside")).toBe(false);
    expect(SPageElement.styles).toMatch(/data-has-aside\]\) \.content \{[^}]*minmax\(0, 2fr\) minmax\(0, 1fr\)[^}]*column-gap: var\(--pos-size-page-column-gap\)/);
  });

  it("centres its title on an iPad and keeps it beside the close control on an iPhone", async () => {
    const pages = await Promise.all(
      ["ipad", "iphone"].map((device) => {
        const host = document.createElement("div");
        host.dataset.device = device;
        document.body.append(host);
        return mount("s-page", () => {}, host);
      }),
    );
    expect(pages.map((page) => page.hasAttribute("data-tablet"))).toEqual([true, false]);
  });

  it("tells the host when the close control is pressed", async () => {
    const page = await mount("s-page");
    const onClose = vi.fn();
    document.body.addEventListener(PAGE_CLOSE_EVENT, onClose);
    page.shadowRoot?.querySelector<HTMLButtonElement>(".close")?.click();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("s-pos-block", () => {
  it("shows its heading, or the placeholder app name when it has none", async () => {
    const named = await mount("s-pos-block", (element) => Object.assign(element, { heading: "Loyalty" }));
    expect(readShadowText(named, ".title")).toBe("Loyalty");
    const unnamed = await mount("s-pos-block");
    expect(readShadowText(unnamed, ".title")).toBe("App name");
  });

  it("has a secondary-actions slot", async () => {
    const block = await mount("s-pos-block", (element) => element.append(createSlotted("s-link", "secondary-actions", "Edit")));
    expect(block.shadowRoot?.querySelector<HTMLSlotElement>("slot[name=secondary-actions]")?.assignedElements()).toHaveLength(1);
  });
});

describe("s-empty-state", () => {
  it("shows heading, subheading and its three slots only when they hold something", async () => {
    const full = await mount("s-empty-state", (element) => {
      Object.assign(element, { heading: "No customers", subheading: "Add one to start" });
      element.append(createSlotted("s-icon", "graphic", ""), createSlotted("s-button", "primary-action", "Add customer"));
    });
    expect(readShadowText(full, ".title")).toBe("No customers");
    expect(readShadowText(full, ".subtitle")).toBe("Add one to start");
    expect(full.shadowRoot?.querySelector<HTMLElement>(".graphic")?.hidden).toBe(false);
    expect(full.shadowRoot?.querySelector<HTMLElement>(".actions")?.hidden).toBe(false);
    const empty = await mount("s-empty-state", (element) => Object.assign(element, { heading: "Nothing here" }));
    expect(empty.shadowRoot?.querySelector<HTMLElement>(".graphic")?.hidden).toBe(true);
    expect(empty.shadowRoot?.querySelector<HTMLElement>(".actions")?.hidden).toBe(true);
  });
});

describe("s-tabs", () => {
  function createTabs(setUp: (tabs: STabsElement) => void = () => {}): Promise<STabsElement> {
    return mount<STabsElement>("s-tabs", (tabs) => {
      tabs.innerHTML = `<s-tab-list><s-tab controls="one">One</s-tab><s-tab controls="two">Two</s-tab><s-tab controls="three">Three</s-tab></s-tab-list>
        <s-tab-panel id="one">Panel one</s-tab-panel><s-tab-panel id="two">Panel two</s-tab-panel><s-tab-panel id="three">Panel three</s-tab-panel>`;
      setUp(tabs);
    });
  }

  function readTabState(tabs: STabsElement): { selected: (string | undefined)[]; visiblePanels: string[] } {
    const items = [...tabs.querySelectorAll("s-tab")];
    return {
      selected: items.filter((tab) => tab.getAttribute("aria-selected") === "true").map((tab) => tab.textContent ?? undefined),
      visiblePanels: [...tabs.querySelectorAll("s-tab-panel")].filter((panel) => !(panel as HTMLElement).hidden).map((panel) => panel.id),
    };
  }

  it("shows the first tab and its panel when no value is given", async () => {
    const tabs = await createTabs();
    expect(readTabState(tabs)).toEqual({ selected: ["One"], visiblePanels: ["one"] });
  });

  it("starts on defaultValue and follows a value that is set later", async () => {
    const tabs = await createTabs((element) => Object.assign(element, { defaultValue: "two" }));
    expect(readTabState(tabs).visiblePanels).toEqual(["two"]);
    tabs.value = "three";
    await tabs.updateComplete;
    expect(readTabState(tabs)).toEqual({ selected: ["Three"], visiblePanels: ["three"] });
  });

  it("selects a clicked tab and fires change with the new value readable on the element", async () => {
    const tabs = await createTabs();
    const onChange = vi.fn((event: Event) => (event.currentTarget as STabsElement).value);
    tabs.addEventListener("change", onChange);
    tabs.querySelectorAll("s-tab")[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await tabs.updateComplete;
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.results[0].value).toBe("two");
    expect(readTabState(tabs).visiblePanels).toEqual(["two"]);
  });

  it("does not fire change for the tab that is already selected, a disabled tab or a disabled set", async () => {
    const tabs = await createTabs();
    const onChange = vi.fn();
    tabs.addEventListener("change", onChange);
    const items = tabs.querySelectorAll("s-tab");
    (items[2] as STabElement).disabled = true;
    items[0].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    items[2].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    tabs.disabled = true;
    items[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("moves between tabs with the arrow keys", async () => {
    const tabs = await createTabs();
    tabs.querySelector("s-tab")?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await tabs.updateComplete;
    expect(readTabState(tabs).selected).toEqual(["Two"]);
  });

  it("handles onChange from Preact", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const onChange = vi.fn();
    render(
      h("s-tabs", { onChange, defaultValue: "a" }, h("s-tab-list", null, h("s-tab", { controls: "a" }, "A"), h("s-tab", { controls: "b" }, "B")), h("s-tab-panel", { id: "a" }, "a"), h("s-tab-panel", { id: "b" }, "b")),
      container,
    );
    container.querySelectorAll("s-tab")[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe("s-pos-list", () => {
  const itemTemplates = posListTemplate`
    <s-pos-list-item templateId="customer"><s-text>{{name}}</s-text></s-pos-list-item>
    <s-pos-list-item templateId="heading" type="text"><s-heading>{{name}}</s-heading></s-pos-list-item>
  `;
  const rows = [
    { id: "h", templateFor: "heading", name: "Members" },
    { id: "1", templateFor: "customer", name: "Jane Doe" },
    { id: "2", templateFor: "customer", name: "Sam Roe" },
  ];

  it("draws one row per data row from its template", async () => {
    const list = await mount<SPosListElement>("s-pos-list", (element) => Object.assign(element, { rows, itemTemplates }));
    const drawn = [...(list.shadowRoot?.querySelectorAll(".row") ?? [])].map((row) => row.textContent);
    expect(drawn).toEqual(["Members", "Jane Doe", "Sam Roe"]);
  });

  it("fires rowclick for a button row with the row and its index, and never for a text row", async () => {
    const list = await mount<SPosListElement>("s-pos-list", (element) => Object.assign(element, { rows, itemTemplates }));
    const onRowClick = vi.fn((event: Event) => (event as CustomEvent).detail);
    list.addEventListener("rowclick", onRowClick);
    const drawn = list.shadowRoot?.querySelectorAll<HTMLElement>(".row") ?? [];
    drawn[0].click();
    drawn[2].click();
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.results[0].value).toEqual({ item: rows[2], index: 2 });
  });

  it("lets the keyboard press a button row", async () => {
    const list = await mount<SPosListElement>("s-pos-list", (element) => Object.assign(element, { rows, itemTemplates }));
    const onRowClick = vi.fn();
    list.addEventListener("rowclick", onRowClick);
    list.shadowRoot?.querySelectorAll(".row")[1].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it("reaches an onRowClick handler set from a Preact render", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const onRowClick = vi.fn((event: { detail: { item: { id: string }; index: number } }) => event.detail);
    render(h("s-pos-list", { rows, itemTemplates, onRowClick }), container);
    const list = container.querySelector<SPosListElement>("s-pos-list");
    await list?.updateComplete;
    list?.shadowRoot?.querySelectorAll<HTMLElement>(".row")[1].click();
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.results[0].value).toEqual({ item: rows[1], index: 1 });
  });

  it("fires loadmore from an onLoadMore handler set from a Preact render when the list is scrolled to its end", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const onLoadMore = vi.fn();
    render(h("s-pos-list", { rows, itemTemplates, onLoadMore }), container);
    const list = container.querySelector<SPosListElement>("s-pos-list");
    if (!list) throw new Error("The list was not rendered");
    await list.updateComplete;
    list.dispatchEvent(new Event("scroll"));
    list.dispatchEvent(new Event("scroll"));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("asks for more rows once per set of rows, and not while more are loading", async () => {
    const list = await mount<SPosListElement>("s-pos-list", (element) => Object.assign(element, { rows, itemTemplates, loadingMore: true }));
    const onLoadMore = vi.fn();
    list.addEventListener("loadmore", onLoadMore);
    list.dispatchEvent(new Event("scroll"));
    expect(onLoadMore).not.toHaveBeenCalled();
    list.loadingMore = false;
    list.dispatchEvent(new Event("scroll"));
    list.dispatchEvent(new Event("scroll"));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    list.rows = [...rows, { id: "3", templateFor: "customer", name: "Next" }];
    list.dispatchEvent(new Event("scroll"));
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });

  it("shows a progress indicator after the last row only while loadingMore is true", async () => {
    const list = await mount<SPosListElement>("s-pos-list", (element) => Object.assign(element, { rows, itemTemplates, loadingMore: true }));
    const indicator = list.shadowRoot?.querySelector<HTMLElement>(".loading");
    expect(indicator?.hidden).toBe(false);
    list.loadingMore = false;
    await list.updateComplete;
    expect(indicator?.hidden).toBe(true);
  });

  it("shows the header slot before the rows", async () => {
    const list = await mount<SPosListElement>("s-pos-list", (element) => {
      Object.assign(element, { rows, itemTemplates });
      element.append(createSlotted("s-banner", "header", "Offline"));
    });
    expect(list.shadowRoot?.querySelector<HTMLSlotElement>("slot[name=header]")?.assignedElements()).toHaveLength(1);
  });

  it("keeps the drawn rows it already had when rows are added at the end", async () => {
    const list = await mount<SPosListElement>("s-pos-list", (element) => Object.assign(element, { rows, itemTemplates }));
    const before = [...(list.shadowRoot?.querySelectorAll(".row") ?? [])];
    list.rows = [...rows, { id: "3", templateFor: "customer", name: "Next" }];
    await list.updateComplete;
    const after = [...(list.shadowRoot?.querySelectorAll(".row") ?? [])];
    expect(after.slice(0, 3)).toEqual(before);
    expect(after.map((row) => row.textContent)).toEqual(["Members", "Jane Doe", "Sam Roe", "Next"]);
  });

  it("does not touch the rows it already had when rows are added at the end", async () => {
    const list = await mount<SPosListElement>("s-pos-list", (element) => Object.assign(element, { rows, itemTemplates }));
    const container = list.shadowRoot?.querySelector(".rows");
    const replaceChildren = vi.spyOn(Element.prototype, "replaceChildren");
    list.rows = [...rows, { id: "3", templateFor: "customer", name: "Next" }];
    await list.updateComplete;
    expect(replaceChildren).not.toHaveBeenCalled();
    expect(container?.children).toHaveLength(4);
    replaceChildren.mockRestore();
  });

  it("reports the index of a kept row in the list as it is now, not as it was when drawn", async () => {
    const list = await mount<SPosListElement>("s-pos-list", (element) => Object.assign(element, { rows, itemTemplates }));
    const onRowClick = vi.fn((event: Event) => (event as CustomEvent).detail);
    list.addEventListener("rowclick", onRowClick);
    list.rows = [rows[0], rows[2], rows[1]];
    await list.updateComplete;
    list.shadowRoot?.querySelectorAll<HTMLElement>(".row")[2].click();
    expect(onRowClick.mock.results[0].value).toEqual({ item: rows[1], index: 2 });
  });

  it("draws every row again when the templates change", async () => {
    const list = await mount<SPosListElement>("s-pos-list", (element) => Object.assign(element, { rows, itemTemplates }));
    const before = list.shadowRoot?.querySelectorAll(".row")[1];
    list.itemTemplates = posListTemplate`<s-pos-list-item templateId="customer"><s-text>Changed {{name}}</s-text></s-pos-list-item><s-pos-list-item templateId="heading" type="text"><s-heading>{{name}}</s-heading></s-pos-list-item>`;
    await list.updateComplete;
    expect(list.shadowRoot?.querySelectorAll(".row")[1]).not.toBe(before);
    expect(list.shadowRoot?.querySelectorAll(".row")[1]?.textContent).toBe("Changed Jane Doe");
  });

  it("fails loudly when a row names a template that does not exist", async () => {
    const list = document.createElement("s-pos-list");
    Object.assign(list, { rows: [{ id: "x", templateFor: "ghost" }], itemTemplates });
    document.body.append(list);
    await expect((list as SPosListElement).updateComplete).rejects.toThrow('row x names template "ghost"');
  });
});

describe("isNearEnd", () => {
  it("is true inside the distance from the end and false above it", () => {
    expect(isNearEnd({ scrollTop: 900, clientHeight: 100, scrollHeight: 1100 }, 150)).toBe(true);
    expect(isNearEnd({ scrollTop: 100, clientHeight: 100, scrollHeight: 1100 }, 150)).toBe(false);
  });
});
