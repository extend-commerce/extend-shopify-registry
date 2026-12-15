// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, inject, it, vi } from "vitest";

import type { AppServerAnswer, AppServerRequest } from "../apis/extension-fetch-stand-in";
import type { ExtensionHostEvents } from "../apis/extension-stand-in-settings";
import { defineExtensionElements } from "../elements/define-extension-elements";
import { createExtensionSession, type ExtensionSession } from "../runtime/extension-preview-session";
import { ACCOUNT_LIST_PAGE_SCENARIO } from "./account-list-page-scenario";
import { resolveExtensionRun, type ResolvedExtensionRun } from "./extension-scenario";

// The global setup bundles every template with the real build script. These tests run the unmodified
// SavedProductsPage.tsx bundle against the scenario's stand-ins.
const entryBaseUrl = inject("extensionFixtureBundleUrls")[ACCOUNT_LIST_PAGE_SCENARIO.name];
const [PAGE_TARGET] = ACCOUNT_LIST_PAGE_SCENARIO.targets;
const LIST_ROUTE = "GET https://app.example.com/wishlist";
const AFTER_PAINT_WAIT_MS = 120;
const REMOVE_ROUTE = "POST https://app.example.com/wishlist/remove";

let session: ExtensionSession | undefined;

beforeAll(() => defineExtensionElements());

afterEach(async () => {
  // Preact schedules effects with a timer and remembers that one is pending. A fake timer that is dropped unfired would leave
  // every later test on the page without effects, so the pending ones run before the real timers come back.
  if (vi.isFakeTimers()) await vi.runOnlyPendingTimersAsync();
  vi.useRealTimers();
  // The same holds for the real animation frame it waits on: let it fire before the next test starts.
  await new Promise((resolve) => setTimeout(resolve, AFTER_PAINT_WAIT_MS));
  session?.dispose();
  session = undefined;
  document.body.replaceChildren();
});

interface Started {
  mount: HTMLElement;
  hostEvents: ExtensionHostEvents;
  requests: AppServerRequest[];
  /** What the app server answers. A test changes an entry to change what the next request gets. */
  appServer: Record<string, AppServerAnswer>;
}

async function startPage(stateKey: string): Promise<Started> {
  if (!entryBaseUrl || !PAGE_TARGET) throw new Error("The global setup built no bundle for the saved products page.");
  const requests: AppServerRequest[] = [];
  const hostEvents: ExtensionHostEvents = { showToast: vi.fn(() => () => {}), closeModal: vi.fn(), navigate: vi.fn() };
  const resolved = resolveExtensionRun(ACCOUNT_LIST_PAGE_SCENARIO, stateKey);
  // Each test gets its own copy of the answers, so a test can change what the next request gets.
  const appServer: Record<string, AppServerAnswer> = { ...resolved.fetch.appServer };
  const run: ResolvedExtensionRun = { ...resolved, fetch: { ...resolved.fetch, appServer, onAppServerRequest: (request) => requests.push(request) } };
  session = createExtensionSession({ scope: window, run, hostEvents, entryBaseUrl, loadModule: (url) => import(/* @vite-ignore */ url) });
  const mount = document.createElement("div");
  document.body.append(mount);
  await session.runTarget(PAGE_TARGET, mount);
  return { mount, hostEvents, requests, appServer };
}

function readProp(element: Element, name: string): string | null {
  const value: unknown = Reflect.get(element, name);
  return typeof value === "string" ? value : element.getAttribute(name);
}

function readRowTitles(mount: ParentNode): string[] {
  return [...mount.querySelectorAll("s-grid s-text")].filter((text) => readProp(text, "type") === "strong").map((text) => text.textContent?.trim() ?? "");
}

function findRemoveButton(mount: ParentNode, title: string): HTMLElement {
  const button = [...mount.querySelectorAll<HTMLElement>("s-button")].find((candidate) => readProp(candidate, "accessibilityLabel") === `Remove ${title} from saved products`);
  if (!button) throw new Error(`No Remove button for ${title}`);
  return button;
}

function findButton(mount: ParentNode, label: string): HTMLElement {
  const button = [...mount.querySelectorAll<HTMLElement>("s-button")].find((candidate) => candidate.textContent?.trim() === label);
  if (!button) throw new Error(`No button says ${label}`);
  return button;
}

function readHeading(mount: ParentNode): string | null {
  const page = mount.querySelector("s-page");
  return page ? readProp(page, "heading") : null;
}

function readSubheading(mount: ParentNode): string | null {
  const page = mount.querySelector("s-page");
  return page ? readProp(page, "subheading") : null;
}

async function waitForRows(mount: ParentNode, count: number): Promise<void> {
  await vi.waitFor(() => expect(readRowTitles(mount)).toHaveLength(count));
}

const CANVAS_TOTE = "Canvas tote, natural";
const CAMP_MUG = "Enamel camp mug, speckled blue";
const NAPKINS = "Linen napkins, set of four";
const CANDLE = "Cedar-scented candle, small";

describe("the saved products page with data", () => {
  it("shows every saved product with its price from the Storefront API, and the count in the subheading", async () => {
    const { mount, requests } = await startPage("ready");
    await waitForRows(mount, 5);

    expect(readHeading(mount)).toBe("Saved products");
    expect(readSubheading(mount)).toBe("5 products");
    expect(readRowTitles(mount)).toEqual([CANVAS_TOTE, CAMP_MUG, NAPKINS, "Beeswax wrap, large", CANDLE]);
    expect(mount.textContent).toContain("$48.00");
    expect(requests).toEqual([{ method: "GET", url: "https://app.example.com/wishlist", body: undefined }]);
  });

  it("marks a sold out product, and a product the shop no longer sells keeps its saved title and still offers Remove", async () => {
    const { mount } = await startPage("ready");
    await waitForRows(mount, 5);

    expect([...mount.querySelectorAll("s-badge")].map((badge) => badge.textContent)).toEqual(["Sold out"]);
    expect(mount.textContent).toContain("This product is no longer sold");
    expect(findRemoveButton(mount, CANDLE)).toBeTruthy();
  });

  it("sends the session token with every request to the app server", async () => {
    const { mount } = await startPage("ready");
    await waitForRows(mount, 5);
    const fetchSpy = vi.spyOn(window, "fetch");
    findRemoveButton(mount, CANVAS_TOTE).click();
    await waitForRows(mount, 4);

    const [, init] = fetchSpy.mock.calls[0] ?? [];
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer preview-session-token");
    expect(fetchSpy.mock.calls.map(([input]) => String(input)).filter((url) => /customer/i.test(url))).toEqual([]);
  });
});

describe("the saved products page before and without data", () => {
  it("keeps its heading and shows skeleton rows with an accessible label while the list loads, and no count yet", async () => {
    const { mount } = await startPage("loading");

    expect(readHeading(mount)).toBe("Saved products");
    expect(readSubheading(mount)).toBeNull();
    expect(mount.querySelectorAll("s-skeleton-paragraph")).toHaveLength(3);
    expect(readProp(mount.querySelector("s-section") ?? mount, "accessibilityLabel")).toBe("Loading your saved products");
  });

  it("says it did not load when the list takes more than 10 seconds, and loads it again on Try again", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount, requests } = await startPage("loading");
    await vi.advanceTimersByTimeAsync(200);
    await vi.advanceTimersByTimeAsync(10_500);

    expect(mount.querySelector("s-banner")?.textContent).toContain("Check the connection, then try again");
    expect(readProp(mount.querySelector("s-banner") ?? mount, "heading")).toBe("Your saved products didn’t load");
    findButton(mount, "Try again").click();
    await vi.advanceTimersByTimeAsync(0);

    expect(requests.filter((request) => request.method === "GET")).toHaveLength(2);
  });

  it("shows an empty section, with no count, and a link to the shop that the merchant set", async () => {
    const { mount } = await startPage("empty");
    await vi.waitFor(() => expect(readProp(mount.querySelector("s-section") ?? mount, "heading")).toBe("Nothing saved yet"));

    expect(mount.textContent).not.toContain("0 products");
    expect(mount.querySelector("s-link")?.getAttribute("href") ?? Reflect.get(mount.querySelector("s-link") ?? {}, "href")).toBe("https://harbour-and-hand.example/collections/all");
  });

  it("leaves the link out when the merchant set no shop link", async () => {
    const { mount } = await startPage("empty-no-link");
    await vi.waitFor(() => expect(readProp(mount.querySelector("s-section") ?? mount, "heading")).toBe("Nothing saved yet"));

    expect(mount.querySelector("s-link")).toBeNull();
  });

  it("says the list did not load, without Shopify's words, when the server cannot be reached", async () => {
    const { mount } = await startPage("load-fails");
    await vi.waitFor(() => expect(mount.querySelector("s-banner")).not.toBeNull());

    expect(readProp(mount.querySelector("s-banner") ?? mount, "heading")).toBe("Your saved products didn’t load");
    expect(mount.textContent).not.toContain("Failed to fetch");
  });

  it("says the list did not load when the product lookup answers with errors", async () => {
    const { mount } = await startPage("products-fail");
    await vi.waitFor(() => expect(mount.querySelector("s-banner")).not.toBeNull());

    expect(mount.textContent).not.toContain("Throttled");
    expect(readRowTitles(mount)).toEqual([]);
  });
});

describe("removing a saved product", () => {
  it("sends the item id with the session token, takes the row out, updates the count and confirms with a toast", async () => {
    const { mount, hostEvents, requests } = await startPage("ready");
    await waitForRows(mount, 5);
    findRemoveButton(mount, CAMP_MUG).click();
    await waitForRows(mount, 4);

    expect(requests.at(-1)).toEqual({ method: "POST", url: "https://app.example.com/wishlist/remove", body: JSON.stringify({ itemId: "saved-2" }) });
    expect(readRowTitles(mount)).not.toContain(CAMP_MUG);
    expect(readSubheading(mount)).toBe("4 products");
    expect(hostEvents.showToast).toHaveBeenCalledWith(`${CAMP_MUG} removed`);
  });

  it("puts the button into loading while the request runs, and two removals at once lose neither", async () => {
    const { mount, appServer } = await startPage("ready");
    await waitForRows(mount, 5);
    appServer[REMOVE_ROUTE] = { delayMs: 150, body: {} };
    findRemoveButton(mount, CANVAS_TOTE).click();
    findRemoveButton(mount, NAPKINS).click();

    await vi.waitFor(() => expect(Reflect.get(findRemoveButton(mount, CANVAS_TOTE), "loading")).toBe(true));
    expect(readRowTitles(mount)).toHaveLength(5);
    await waitForRows(mount, 3);

    expect(readRowTitles(mount)).toEqual([CAMP_MUG, "Beeswax wrap, large", CANDLE]);
  });

  it("names the product and says removing did not finish when the server fails, never the server's own message, and loads the list again", async () => {
    const { mount, requests } = await startPage("remove-fails");
    await waitForRows(mount, 5);
    findRemoveButton(mount, CAMP_MUG).click();
    await vi.waitFor(() => expect(mount.querySelector("s-banner")).not.toBeNull());

    expect(readProp(mount.querySelector("s-banner") ?? mount, "heading")).toBe("Removing “Enamel camp mug, speckled blue” didn’t finish");
    expect(readProp(mount.querySelector("s-banner") ?? mount, "tone")).toBe("critical");
    expect(mount.textContent).not.toContain("Busy");
    await vi.waitFor(() => expect(requests.filter((request) => request.method === "GET")).toHaveLength(2));
    expect(readRowTitles(mount)).toContain(CAMP_MUG);
  });

  it("says removing did not finish, and not that nothing changed, when the server answers after 10 seconds", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await startPage("remove-slow");
    await vi.advanceTimersByTimeAsync(500);
    findRemoveButton(mount, CANVAS_TOTE).click();
    await vi.advanceTimersByTimeAsync(10_500);

    const banner = mount.querySelector("s-banner");
    expect(readProp(banner ?? mount, "heading")).toBe("Removing “Canvas tote, natural” didn’t finish");
    expect(banner?.textContent).toBe("Check your list, then try again if it’s still there");
    expect(banner?.textContent).not.toMatch(/not removed|nothing changed|wasn’t removed/i);
  });

  it("clears the failure when the same product is tried again and the server answers", async () => {
    const { mount, appServer } = await startPage("remove-fails");
    await waitForRows(mount, 5);
    findRemoveButton(mount, CAMP_MUG).click();
    await vi.waitFor(() => expect(mount.querySelector("s-banner")).not.toBeNull());
    appServer[REMOVE_ROUTE] = { body: {} };
    findRemoveButton(mount, CAMP_MUG).click();

    await vi.waitFor(() => expect(readRowTitles(mount)).not.toContain(CAMP_MUG));
    expect(mount.querySelector("s-banner")).toBeNull();
  });

  it("keeps a product gone when a list load that began before the removal answers with it afterwards", async () => {
    const { mount, appServer } = await startPage("remove-fails");
    await waitForRows(mount, 5);
    // The failed removal starts a second load. That load answers late, with the full list.
    appServer[LIST_ROUTE] = { delayMs: 250, body: { items: ACCOUNT_LIST_PAGE_ITEMS } };
    findRemoveButton(mount, CAMP_MUG).click();
    await vi.waitFor(() => expect(mount.querySelector("s-banner")).not.toBeNull());
    appServer[REMOVE_ROUTE] = { body: {} };
    findRemoveButton(mount, CANVAS_TOTE).click();
    await vi.waitFor(() => expect(readRowTitles(mount)).not.toContain(CANVAS_TOTE));
    await new Promise((resolve) => setTimeout(resolve, 400));

    expect(readRowTitles(mount)).not.toContain(CANVAS_TOTE);
  });

  it("lets only the newest load write to the page, so an older slow answer never replaces a newer one", async () => {
    const { mount, appServer } = await startPage("remove-fails");
    await waitForRows(mount, 5);
    // Two failed removals start two loads. The first answers late with five rows, the second at once with two.
    appServer[LIST_ROUTE] = { delayMs: 300, body: { items: ACCOUNT_LIST_PAGE_ITEMS } };
    findRemoveButton(mount, CAMP_MUG).click();
    await vi.waitFor(() => expect(mount.querySelector("s-banner")).not.toBeNull());
    appServer[LIST_ROUTE] = { body: { items: ACCOUNT_LIST_PAGE_ITEMS.slice(0, 2) } };
    findRemoveButton(mount, NAPKINS).click();
    await waitForRows(mount, 2);
    await new Promise((resolve) => setTimeout(resolve, 450));

    expect(readRowTitles(mount)).toHaveLength(2);
  });

  it("keeps the list and warns that it may be out of date when the list cannot be loaded again after a failed removal", async () => {
    const { mount, appServer } = await startPage("remove-fails");
    await waitForRows(mount, 5);
    appServer[LIST_ROUTE] = { rejectWith: "Failed to fetch" };
    findRemoveButton(mount, CAMP_MUG).click();
    await vi.waitFor(() => expect([...mount.querySelectorAll("s-banner")].map((banner) => readProp(banner, "heading")).sort()).toEqual(["Removing “Enamel camp mug, speckled blue” didn’t finish", "Your list may be out of date"]));

    expect(readRowTitles(mount)).toHaveLength(5);
  });
});

describe("the saved products page at its worst", () => {
  it("shows every row of a long list, with a very long title, as text that can wrap", async () => {
    const { mount } = await startPage("worst-case");
    await waitForRows(mount, 14);

    expect(readRowTitles(mount)[0]).toContain("Hand-dyed indigo linen tablecloth");
    expect(readSubheading(mount)).toBe("14 products");
  });
});

// The items the scenario's list answers with, in the shape the page reads.
const ACCOUNT_LIST_PAGE_ITEMS: { id: string; productId: string; title: string }[] = [
  { id: "saved-1", productId: "gid://shopify/Product/2000", title: CANVAS_TOTE },
  { id: "saved-2", productId: "gid://shopify/Product/2001", title: CAMP_MUG },
  { id: "saved-3", productId: "gid://shopify/Product/2002", title: NAPKINS },
  { id: "saved-4", productId: "gid://shopify/Product/2003", title: "Beeswax wrap, large" },
  { id: "saved-5", productId: "gid://shopify/Product/2004", title: CANDLE },
];
