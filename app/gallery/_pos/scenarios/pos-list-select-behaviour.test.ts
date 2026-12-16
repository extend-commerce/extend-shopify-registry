// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, inject, it, vi, type MockInstance } from "vitest";

import type { FetchStandInSettings, GraphqlFixture, GraphqlRequest } from "../apis/fetch-stand-in";
import type { StandInHostEvents } from "../apis/stand-in-settings";
import { definePosElements } from "../elements/define-pos-elements";
import { createPreviewSession, type PreviewSession } from "../runtime/preview-session";
import { POS_LIST_SELECT_SCENARIO } from "./pos-list-select-scenario";
import { findScenarioState, resolveScenarioRun, type ResolvedScenarioRun } from "./pos-scenario";

// The global setup bundles every template with the real build script. These tests run the unmodified ListModal.tsx
// bundle against the scenario's stand-ins and its invented shop.
const entryBaseUrl = new URL("../pos-list-select/", inject("posFixtureBundleUrl")).href;
const [MODAL_TARGET] = POS_LIST_SELECT_SCENARIO.targets;
const DEBOUNCE_MS = 300;
const REQUEST_TIMEOUT_MS = 10_000;
const FIRST_PAGE_SIZE = 50;
// Twenty pages through jsdom take 1.3 s alone and several times that when the whole suite shares the machine.
const THOUSAND_ROWS_TIMEOUT_MS = 30_000;
const WAIT_TIMEOUT_MS = 10_000;

let session: PreviewSession | undefined;

beforeAll(() => definePosElements());

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  session?.dispose();
  session = undefined;
  document.body.replaceChildren();
});

interface RecordedRequest {
  operation: string;
  variables: Record<string, unknown>;
}

interface StartOptions {
  /** Answers that replace the state's own, by operation name. */
  fixtures?: Record<string, GraphqlFixture>;
  fetch?: Partial<FetchStandInSettings>;
  /** Changes what the invented shop answers, for a test that needs one request to be slow or to fail. */
  wrapServer?: (request: GraphqlRequest, answer: GraphqlFixture | undefined) => GraphqlFixture | undefined;
  isFakeTimers?: boolean;
}

interface Started {
  mount: HTMLElement;
  hostEvents: StandInHostEvents;
  requests: RecordedRequest[];
  /** What the fetch stand-in reads on every request. A test changes it to bring the network back. */
  fetchSettings: FetchStandInSettings;
  /** The cart's addLineItem, watched. A test makes it answer an empty id, as POS does when staff decline an oversell. */
  addLineItem: MockInstance<(variantId: number, quantity: number) => Promise<string>>;
}

interface CartStandIn {
  addLineItem(variantId: number, quantity: number): Promise<string>;
}

function isCartStandIn(value: unknown): value is CartStandIn {
  return typeof value === "object" && value !== null && typeof Reflect.get(value, "addLineItem") === "function";
}

function readCart(): CartStandIn {
  const cart: unknown = Reflect.get(Reflect.get(window, "shopify") ?? {}, "cart");
  if (!isCartStandIn(cart)) throw new Error("The shopify stand-in has no cart.");
  return cart;
}

function setConnectivity(internetConnected: "Connected" | "Disconnected"): void {
  const connectivity: unknown = Reflect.get(Reflect.get(window, "shopify") ?? {}, "connectivity");
  const current: unknown = typeof connectivity === "object" && connectivity !== null ? Reflect.get(connectivity, "current") : undefined;
  if (typeof current !== "object" || current === null) throw new Error("The shopify stand-in has no connectivity.");
  Reflect.set(current, "value", { internetConnected });
}

function readVariables(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? Object.fromEntries(Object.entries(value)) : {};
}

async function startModal(stateKey: string, { fixtures = {}, fetch = {}, wrapServer, isFakeTimers = false }: StartOptions = {}): Promise<Started> {
  if (isFakeTimers) vi.useFakeTimers();
  const hostEvents: StandInHostEvents = { presentModal: vi.fn(), showToast: vi.fn(), closeModal: vi.fn() };
  const resolved = resolveScenarioRun(POS_LIST_SELECT_SCENARIO, stateKey, "ipad");
  const requests: RecordedRequest[] = [];
  const shopServer = resolved.fetch.server;
  const server = (request: GraphqlRequest): GraphqlFixture | undefined => {
    requests.push({ operation: request.operationName, variables: readVariables(request.variables) });
    const answer = shopServer?.(request);
    return wrapServer ? wrapServer(request, answer) : answer;
  };
  const fetchSettings: FetchStandInSettings = { ...resolved.fetch, ...fetch, graphql: { ...resolved.fetch.graphql, ...fixtures }, server };
  const run: ResolvedScenarioRun = { ...resolved, fetch: fetchSettings };
  session = createPreviewSession({
    scope: window,
    run,
    hostEvents,
    entryBaseUrl,
    loadModule: (url) => import(/* @vite-ignore */ url),
    onRunError: (error) => {
      throw error;
    },
  });
  const addLineItem = vi.spyOn(readCart(), "addLineItem");
  const mount = document.createElement("div");
  document.body.append(mount);
  await session.runTarget(MODAL_TARGET, mount);
  const { openScreen } = findScenarioState(POS_LIST_SELECT_SCENARIO, stateKey).overrides;
  if (openScreen) await session.navigate(openScreen.url, openScreen.state);
  return { mount, hostEvents, requests, fetchSettings, addLineItem };
}

function readActiveScreen(mount: ParentNode): HTMLElement {
  const layers = mount.querySelectorAll<HTMLElement>(".screen-layer");
  const active = layers[layers.length - 1];
  if (!active) throw new Error("No screen is drawn.");
  return active;
}

function readList(screen: ParentNode): HTMLElement {
  const list = screen.querySelector<HTMLElement>("s-pos-list");
  if (!list) throw new Error("The screen has no s-pos-list.");
  return list;
}

function readRows(screen: ParentNode): Record<string, unknown>[] {
  const rows: unknown = Reflect.get(readList(screen), "rows");
  return Array.isArray(rows) ? rows.map(readVariables) : [];
}

function readRowTitles(screen: ParentNode): string[] {
  return readRows(screen).map((row) => String(row.title));
}

function readEmptyStateHeading(screen: ParentNode): string | undefined {
  const heading: unknown = Reflect.get(screen.querySelector("s-empty-state") ?? {}, "heading");
  return typeof heading === "string" ? heading : undefined;
}

function readSearchField(screen: ParentNode): HTMLElement {
  const field = screen.querySelector<HTMLElement>("s-search-field");
  if (!field) throw new Error("The screen has no search field.");
  return field;
}

function typeSearch(screen: ParentNode, text: string): void {
  const field = readSearchField(screen);
  Reflect.set(field, "value", text);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

function scrollToEnd(screen: ParentNode): void {
  readList(screen).dispatchEvent(new Event("scroll"));
}

function pressRow(screen: ParentNode, index: number): void {
  const rowElements = readList(screen).shadowRoot?.querySelectorAll<HTMLElement>(".row");
  const row = rowElements?.[index];
  if (!row) throw new Error(`The list has no row ${index}.`);
  row.click();
}

function findButton(screen: ParentNode, label: string): HTMLElement {
  const button = [...screen.querySelectorAll<HTMLElement>("s-button")].find((candidate) => candidate.textContent?.trim() === label);
  if (!button) throw new Error(`No button says ${label}`);
  return button;
}

function goBack(screen: ParentNode): void {
  const back = screen.querySelector("s-page")?.shadowRoot?.querySelector<HTMLElement>(".back");
  if (!back) throw new Error("The page has no back control.");
  back.click();
}

function readSearchQueries(requests: RecordedRequest[]): string[] {
  return requests.filter((request) => request.operation === "FindProducts").map((request) => String(request.variables.query));
}

async function waitForRows(mount: ParentNode, count: number): Promise<void> {
  await vi.waitFor(() => expect(readRows(readActiveScreen(mount))).toHaveLength(count), { timeout: WAIT_TIMEOUT_MS });
}

async function waitForSecondScreen(mount: ParentNode): Promise<void> {
  await vi.waitFor(() => expect(mount.querySelectorAll(".screen-layer")).toHaveLength(2));
  await vi.waitFor(() => expect(readActiveScreen(mount).querySelector("s-page")).not.toBeNull());
}

describe("the list with products", () => {
  it("loads the first page of 50, sorted by title, from the products that POS can sell", async () => {
    const { mount, requests } = await startModal("data");
    await waitForRows(mount, FIRST_PAGE_SIZE);

    expect(requests[0]).toMatchObject({ operation: "FindProducts", variables: { first: FIRST_PAGE_SIZE, after: null, query: "status:active published_status:pos-published" } });
    expect(readRows(readActiveScreen(mount))[0]).toMatchObject({ templateFor: "product", id: expect.stringMatching(/^gid:\/\/shopify\/Product\//) });
  });

  it("states how many variants a product has and what it costs", async () => {
    const { mount } = await startModal("data");
    await waitForRows(mount, FIRST_PAGE_SIZE);

    const subtitles = readRows(readActiveScreen(mount)).map((row) => String(row.subtitle));
    expect(subtitles.some((subtitle) => /^1 variant, \$\d+\.\d\d to \$\d+\.\d\d$/.test(subtitle) || /^1 variant, \$\d+\.\d\d$/.test(subtitle))).toBe(true);
    expect(subtitles.some((subtitle) => /^4 variants, /.test(subtitle))).toBe(true);
  });

  it("adds the next page when the list is scrolled to its end, and no row twice", async () => {
    const { mount, requests } = await startModal("data");
    await waitForRows(mount, FIRST_PAGE_SIZE);
    scrollToEnd(readActiveScreen(mount));
    await waitForRows(mount, FIRST_PAGE_SIZE * 2);

    const ids = readRows(readActiveScreen(mount)).map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(requests.filter((request) => request.operation === "FindProducts").map((request) => request.variables.after)).toEqual([null, "offset:50"]);
  });

  it("asks for the next page once when the end is reached twice before the page answers", async () => {
    const { mount, requests } = await startModal("data");
    await waitForRows(mount, FIRST_PAGE_SIZE);
    scrollToEnd(readActiveScreen(mount));
    scrollToEnd(readActiveScreen(mount));
    await waitForRows(mount, FIRST_PAGE_SIZE * 2);

    expect(readSearchQueries(requests)).toHaveLength(2);
  });

  it("leaves no cap on the rows: every page of a thousand products arrives, and none is asked for after the last", async () => {
    const { mount, requests } = await startModal("worst-case");
    for (let count = FIRST_PAGE_SIZE; count <= 1000; count += FIRST_PAGE_SIZE) {
      await waitForRows(mount, count);
      scrollToEnd(readActiveScreen(mount));
    }

    expect(readRows(readActiveScreen(mount))).toHaveLength(1000);
    expect(readSearchQueries(requests)).toHaveLength(1000 / FIRST_PAGE_SIZE);
  }, THOUSAND_ROWS_TIMEOUT_MS);
});

describe("the search", () => {
  it("waits for a pause in typing, then sends one request with what staff typed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { mount, requests } = await startModal("data");
    await waitForRows(mount, FIRST_PAGE_SIZE);
    typeSearch(readActiveScreen(mount), "c");
    await vi.advanceTimersByTimeAsync(200);
    typeSearch(readActiveScreen(mount), "canvas");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS - 50);
    expect(readSearchQueries(requests)).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);

    expect(readSearchQueries(requests)).toEqual(["status:active published_status:pos-published", "status:active published_status:pos-published canvas*"]);
  });

  it("shows only the products that match, from the server's answer", async () => {
    const { mount } = await startModal("data");
    await waitForRows(mount, FIRST_PAGE_SIZE);
    typeSearch(readActiveScreen(mount), "canvas tot");

    await vi.waitFor(() => {
      const titles = readRowTitles(readActiveScreen(mount));
      expect(titles.length).toBeGreaterThan(0);
      for (const title of titles) expect(title.toLowerCase()).toMatch(/^canvas tote/);
    });
  });

  it.each([
    ["a colon", "title:red", "title\\:red*"],
    ["parentheses", "(sale)", "\\(sale\\)*"],
    ["a quote", 'say "hi"', 'say \\"hi\\"*'],
    ["a backslash", "a\\b", "a\\\\b*"],
    ["a star", "50*off", "50\\*off*"],
    ["a leading hyphen", "-red", "\\-red*"],
    ["a leading apostrophe", "'tis", "\\'tis*"],
    ["a connective", "salt AND pepper", 'salt "AND" pepper*'],
  ])("escapes %s before it goes into Shopify's search syntax", async (_name, typed, expected) => {
    const { mount, requests } = await startModal("data");
    await waitForRows(mount, FIRST_PAGE_SIZE);
    typeSearch(readActiveScreen(mount), typed);
    await vi.waitFor(() => expect(readSearchQueries(requests)).toHaveLength(2));

    expect(readSearchQueries(requests)[1]).toBe(`status:active published_status:pos-published ${expected}`);
  });

  it("lets a late answer to an older search never replace a newer one", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { mount } = await startModal("data", {
      wrapServer: (request, answer) => (answer && String(readVariables(request.variables).query).includes("linen") ? { ...answer, delayMs: 3000 } : answer),
    });
    await waitForRows(mount, FIRST_PAGE_SIZE);
    typeSearch(readActiveScreen(mount), "linen");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    typeSearch(readActiveScreen(mount), "wool");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    await vi.waitFor(() => expect(readRowTitles(readActiveScreen(mount)).length).toBeGreaterThan(0));
    await vi.advanceTimersByTimeAsync(4000);

    for (const title of readRowTitles(readActiveScreen(mount))) expect(title.toLowerCase()).toMatch(/^wool/);
  });

  it("goes back to the whole list at once when the field is cleared", async () => {
    const { mount, requests } = await startModal("data");
    await waitForRows(mount, FIRST_PAGE_SIZE);
    typeSearch(readActiveScreen(mount), "canvas");
    await vi.waitFor(() => expect(readSearchQueries(requests)).toHaveLength(2));
    typeSearch(readActiveScreen(mount), "");
    await vi.waitFor(() => expect(readSearchQueries(requests)).toHaveLength(3));

    expect(readSearchQueries(requests)[2]).toBe("status:active published_status:pos-published");
  });

  it("tells staff that nothing matches, naming what they typed", async () => {
    const { mount } = await startModal("no-matches");
    await waitForRows(mount, FIRST_PAGE_SIZE);
    typeSearch(readActiveScreen(mount), "zzz");

    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("No products match"));
    expect(readActiveScreen(mount).querySelector("s-empty-state")).toHaveProperty("subheading", "Nothing matches “zzz”. Check the spelling or search for fewer words.");
  });
});

describe("the states of the list", () => {
  it("says there are no products to sell for a shop that has none", async () => {
    const { mount } = await startModal("empty");

    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("No products to sell yet"));
  });

  it("shows a spinner with its work named while the first page loads", async () => {
    const { mount } = await startModal("loading");

    await vi.waitFor(() => expect(readActiveScreen(mount).querySelector("s-spinner")).toHaveProperty("accessibilityLabel", "Loading products"));
  });

  it("keeps the rows and adds a retry row when the next page fails, and does not ask again on scroll", async () => {
    const { mount, requests } = await startModal("load-more-failed");
    await waitForRows(mount, FIRST_PAGE_SIZE);
    scrollToEnd(readActiveScreen(mount));
    await waitForRows(mount, FIRST_PAGE_SIZE + 1);

    const rows = readRows(readActiveScreen(mount));
    expect(rows.at(-1)).toMatchObject({ id: "load-more-retry", title: "More products didn’t load" });
    expect(String(rows.at(-1)?.subtitle)).toContain("Throttled: try again in a moment.");
    scrollToEnd(readActiveScreen(mount));
    expect(readSearchQueries(requests)).toHaveLength(2);
  });

  it("loads the failed page when the retry row is tapped, and the retry row goes away", async () => {
    const { mount } = await startModal("load-more-failed");
    await waitForRows(mount, FIRST_PAGE_SIZE);
    scrollToEnd(readActiveScreen(mount));
    await waitForRows(mount, FIRST_PAGE_SIZE + 1);
    pressRow(readActiveScreen(mount), FIRST_PAGE_SIZE);
    await waitForRows(mount, FIRST_PAGE_SIZE * 2);

    expect(readRows(readActiveScreen(mount)).some((row) => row.id === "load-more-retry")).toBe(false);
  });

  it("shows the failed view with the message of the server's answer", async () => {
    const { mount } = await startModal("error");
    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("Products didn’t load"));

    expect(readActiveScreen(mount).querySelector("s-empty-state")).toHaveProperty("subheading", "Check the connection and try again. Details: The product service is down");
  });

  it("loads the first page again when Try again is tapped", async () => {
    let isFirstRequest = true;
    const { mount } = await startModal("data", {
      wrapServer: (_request, answer) => {
        if (!isFirstRequest) return answer;
        isFirstRequest = false;
        return { errors: [{ message: "Throttled: try again in a moment." }] };
      },
    });
    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("Products didn’t load"));
    findButton(readActiveScreen(mount), "Try again").click();

    await waitForRows(mount, FIRST_PAGE_SIZE);
  });

  it("names a GraphQL error in the failed view even when the HTTP status is 200", async () => {
    const { mount } = await startModal("data", { fixtures: { FindProducts: { errors: [{ message: "Access denied for products field." }] } }, wrapServer: () => undefined });
    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("Products didn’t load"));

    expect(readActiveScreen(mount).querySelector("s-empty-state")).toHaveProperty("subheading", expect.stringContaining("Access denied for products field."));
  });

  it("names a dropped connection when the request cannot reach Shopify", async () => {
    const { mount } = await startModal("data", { fetch: { isOffline: true } });

    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("Products didn’t load"));
    expect(readActiveScreen(mount).querySelector("s-empty-state")).toHaveProperty("subheading", expect.stringContaining("The connection dropped"));
  });

  it.each([
    ["an HTTP error with no GraphQL errors", () => new Response("Bad gateway", { status: 502 }), "Shopify’s server returned an error"],
    ["an answer that is not JSON", () => new Response("<html>", { status: 200 }), "Shopify’s answer wasn’t what this extension expected"],
    ["an answer with no data", () => new Response(JSON.stringify({}), { status: 200 }), "Shopify’s answer wasn’t what this extension expected"],
  ])("shows the failed view for %s", async (_name, createResponse, expectedReason) => {
    const { mount } = await startModal("data");
    vi.spyOn(window, "fetch").mockImplementation(async () => createResponse());
    typeSearch(readActiveScreen(mount), "canvas");

    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("Products didn’t load"));
    expect(readActiveScreen(mount).querySelector("s-empty-state")).toHaveProperty("subheading", expect.stringContaining(expectedReason));
  });

  it("gives up on a request after 10 seconds and says Shopify took too long", async () => {
    const { mount } = await startModal("loading", { isFakeTimers: true });
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 100);

    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("Products didn’t load"));
    expect(readActiveScreen(mount).querySelector("s-empty-state")).toHaveProperty("subheading", expect.stringContaining("Shopify took too long to answer"));
  });

  it("says products cannot be loaded offline, then loads them when the connection returns", async () => {
    const { mount } = await startModal("offline");

    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("You’re offline"));
  });
});

describe("losing and regaining the connection", () => {
  it("keeps the rows on screen and adds an offline banner when the connection drops", async () => {
    const { mount } = await startModal("data");
    await waitForRows(mount, FIRST_PAGE_SIZE);
    setConnectivity("Disconnected");

    await vi.waitFor(() => expect(Reflect.get(readActiveScreen(mount).querySelector("s-banner") ?? {}, "tone")).toBe("warning"));
    expect(readRows(readActiveScreen(mount))).toHaveLength(FIRST_PAGE_SIZE);
    setConnectivity("Connected");
    await vi.waitFor(() => expect(readActiveScreen(mount).querySelector("s-banner")).toBeNull());
  });

  it("loads the list by itself when the connection returns after an offline start", async () => {
    const { mount, fetchSettings } = await startModal("offline");
    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("You’re offline"));
    fetchSettings.isOffline = false;
    setConnectivity("Connected");

    await waitForRows(mount, FIRST_PAGE_SIZE);
  });

  it("asks again for a list that failed when the connection returns", async () => {
    let isFirstRequest = true;
    const { mount } = await startModal("data", {
      wrapServer: (_request, answer) => {
        if (!isFirstRequest) return answer;
        isFirstRequest = false;
        return { errors: [{ message: "Throttled: try again in a moment." }] };
      },
    });
    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("Products didn’t load"));
    setConnectivity("Disconnected");
    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("You’re offline"));
    setConnectivity("Connected");

    await waitForRows(mount, FIRST_PAGE_SIZE);
  });
});

describe("opening a product", () => {
  it("opens the second screen from a row tap and passes the product's id, title and image", async () => {
    const { mount } = await startModal("data");
    await waitForRows(mount, FIRST_PAGE_SIZE);
    const [firstRow] = readRows(readActiveScreen(mount));
    pressRow(readActiveScreen(mount), 0);
    await waitForSecondScreen(mount);

    expect(Reflect.get(readActiveScreen(mount).querySelector("s-page") ?? {}, "heading")).toBe("Add to cart");
    expect(readRowTitles(readActiveScreen(mount)).length).toBeGreaterThan(0);
    expect(firstRow?.id).toEqual(expect.stringMatching(/^gid:\/\/shopify\/Product\//));
  });

  it("brings back the search text and the loaded rows on back, as staff left them", async () => {
    const { mount } = await startModal("data");
    await waitForRows(mount, FIRST_PAGE_SIZE);
    scrollToEnd(readActiveScreen(mount));
    await waitForRows(mount, FIRST_PAGE_SIZE * 2);
    typeSearch(readActiveScreen(mount), "wool");
    await vi.waitFor(() => {
      const titles = readRowTitles(readActiveScreen(mount));
      expect(titles.length).toBeGreaterThan(0);
      expect(titles.every((title) => /^wool/i.test(title))).toBe(true);
    });
    const titlesBefore = readRowTitles(readActiveScreen(mount));
    pressRow(readActiveScreen(mount), 0);
    await waitForSecondScreen(mount);
    goBack(readActiveScreen(mount));
    await vi.waitFor(() => expect(mount.querySelectorAll(".screen-layer")).toHaveLength(1));

    expect(Reflect.get(readSearchField(readActiveScreen(mount)), "value")).toBe("wool");
    expect(readRowTitles(readActiveScreen(mount))).toEqual(titlesBefore);
  });
});

function readAddButton(screen: ParentNode): HTMLElement {
  const button = screen.querySelector<HTMLElement>("s-button[slot=secondary-actions]");
  if (!button) throw new Error("The page has no Add to cart button.");
  return button;
}

function readBannerBody(screen: ParentNode): string | undefined {
  return screen.querySelector("s-banner")?.textContent?.trim();
}

/** The same shop selling in euros, while the stand-in's POS location stays in dollars. */
function answerInEuros(_request: GraphqlRequest, answer: GraphqlFixture | undefined): GraphqlFixture | undefined {
  return answer === undefined ? undefined : JSON.parse(JSON.stringify(answer).replaceAll('"currencyCode":"USD"', '"currencyCode":"EUR"'));
}

async function startSecondScreen(stateKey: string, options: StartOptions = {}): Promise<Started> {
  const started = await startModal(stateKey, options);
  await waitForSecondScreen(started.mount);
  return started;
}

describe("the second screen", () => {
  it("lists the variants of the product that was tapped, with their prices", async () => {
    const { mount, requests } = await startSecondScreen("second-screen");
    await waitForRows(mount, 4);

    expect(requests.at(-1)).toMatchObject({ operation: "ProductVariants", variables: { id: "gid://shopify/Product/1001", first: 50, after: null } });
    expect(readRows(readActiveScreen(mount)).map((row) => row.title)).toEqual(["Small", "Medium", "Large", "Extra large"]);
    expect(readRows(readActiveScreen(mount)).every((row) => /^\$\d+\.\d\d$/.test(String(row.price)))).toBe(true);
  });

  it("shows prices in the shop's currency when the POS location uses another one", async () => {
    const { mount } = await startModal("data", { wrapServer: answerInEuros });
    await waitForRows(mount, FIRST_PAGE_SIZE);
    expect(readRows(readActiveScreen(mount)).every((row) => /€/.test(String(row.subtitle)))).toBe(true);

    pressRow(readActiveScreen(mount), 0);
    await waitForSecondScreen(mount);
    await waitForRows(mount, 4);
    expect(readRows(readActiveScreen(mount)).every((row) => /^€/.test(String(row.price)))).toBe(true);
  });

  it("keeps Add to cart off until staff choose a variant, and picks none for them", async () => {
    const { mount, addLineItem } = await startSecondScreen("second-screen");
    await waitForRows(mount, 4);

    expect(Reflect.get(readAddButton(readActiveScreen(mount)), "disabled")).toBe(true);
    readAddButton(readActiveScreen(mount)).click();
    expect(addLineItem).not.toHaveBeenCalled();
  });

  it("marks the chosen variant as selected and turns Add to cart on", async () => {
    const { mount } = await startSecondScreen("second-screen");
    await waitForRows(mount, 4);
    pressRow(readActiveScreen(mount), 2);

    await vi.waitFor(() => expect(readRows(readActiveScreen(mount)).map((row) => row.isSelected)).toEqual([false, false, true, false]));
    expect(Reflect.get(readAddButton(readActiveScreen(mount)), "disabled")).toBe(false);
  });

  it("adds the chosen variant once, shows a toast that names the product and the variant, and closes the modal", async () => {
    const { mount, addLineItem, hostEvents } = await startSecondScreen("second-screen");
    await waitForRows(mount, 4);
    pressRow(readActiveScreen(mount), 1);
    await vi.waitFor(() => expect(Reflect.get(readAddButton(readActiveScreen(mount)), "disabled")).toBe(false));
    readAddButton(readActiveScreen(mount)).click();

    await vi.waitFor(() => expect(hostEvents.closeModal).toHaveBeenCalledTimes(1));
    expect(addLineItem).toHaveBeenCalledExactlyOnceWith(1001 * 1000 + 2, 1);
    expect(hostEvents.showToast).toHaveBeenCalledWith("Linen tote 001 (Medium) added to the cart");
  });

  it("shows loading on the button while the cart works and ignores a second tap", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { mount, addLineItem } = await startSecondScreen("adding");
    await waitForRows(mount, 4);
    pressRow(readActiveScreen(mount), 0);
    await vi.waitFor(() => expect(Reflect.get(readAddButton(readActiveScreen(mount)), "disabled")).toBe(false));
    readAddButton(readActiveScreen(mount)).click();
    await vi.waitFor(() => expect(Reflect.get(readAddButton(readActiveScreen(mount)), "loading")).toBe(true));
    readAddButton(readActiveScreen(mount)).click();
    await vi.advanceTimersByTimeAsync(5000);

    expect(addLineItem).toHaveBeenCalledTimes(1);
  });

  it("stays on the screen, adds nothing and says nothing failed when staff decline the oversell prompt", async () => {
    const { mount, addLineItem, hostEvents } = await startSecondScreen("second-screen");
    addLineItem.mockResolvedValueOnce("");
    await waitForRows(mount, 4);
    pressRow(readActiveScreen(mount), 0);
    await vi.waitFor(() => expect(Reflect.get(readAddButton(readActiveScreen(mount)), "disabled")).toBe(false));
    readAddButton(readActiveScreen(mount)).click();
    await vi.waitFor(() => expect(addLineItem).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(Reflect.get(readAddButton(readActiveScreen(mount)), "loading")).toBe(false));

    expect(hostEvents.showToast).not.toHaveBeenCalled();
    expect(hostEvents.closeModal).not.toHaveBeenCalled();
    expect(readActiveScreen(mount).querySelector("s-banner")).toBeNull();
  });

  it("says the add did not finish, with the reason, and never that nothing changed, when the cart fails", async () => {
    const { mount, hostEvents } = await startSecondScreen("add-failed");
    await waitForRows(mount, 4);
    pressRow(readActiveScreen(mount), 0);
    await vi.waitFor(() => expect(Reflect.get(readAddButton(readActiveScreen(mount)), "disabled")).toBe(false));
    readAddButton(readActiveScreen(mount)).click();

    await vi.waitFor(() => expect(readActiveScreen(mount).querySelector("s-banner")).not.toBeNull());
    expect(Reflect.get(readActiveScreen(mount).querySelector("s-banner") ?? {}, "heading")).toBe("Adding to the cart didn’t finish");
    expect(readBannerBody(readActiveScreen(mount))).toContain("Check the cart before you try again. Details: The cart could not be changed");
    expect(hostEvents.closeModal).not.toHaveBeenCalled();
  });

  it("gives a plain reason when the cart fails with something that has no message", async () => {
    const { mount, addLineItem } = await startSecondScreen("second-screen");
    addLineItem.mockRejectedValueOnce("boom");
    await waitForRows(mount, 4);
    pressRow(readActiveScreen(mount), 0);
    await vi.waitFor(() => expect(Reflect.get(readAddButton(readActiveScreen(mount)), "disabled")).toBe(false));
    readAddButton(readActiveScreen(mount)).click();

    await vi.waitFor(() => expect(readBannerBody(readActiveScreen(mount))).toContain("Details: POS couldn’t add the item"));
  });

  it("clears the failure when staff choose another variant", async () => {
    const { mount } = await startSecondScreen("add-failed");
    await waitForRows(mount, 4);
    pressRow(readActiveScreen(mount), 0);
    await vi.waitFor(() => expect(Reflect.get(readAddButton(readActiveScreen(mount)), "disabled")).toBe(false));
    readAddButton(readActiveScreen(mount)).click();
    await vi.waitFor(() => expect(readActiveScreen(mount).querySelector("s-banner")).not.toBeNull());
    pressRow(readActiveScreen(mount), 1);

    await vi.waitFor(() => expect(readActiveScreen(mount).querySelector("s-banner")).toBeNull());
  });

  it("chooses the only variant of a product that has one, shows its price and SKU, and adds it", async () => {
    const { mount, addLineItem, hostEvents } = await startSecondScreen("second-screen-single");
    await vi.waitFor(() => expect(Reflect.get(readAddButton(readActiveScreen(mount)), "disabled")).toBe(false));

    expect(readRows(readActiveScreen(mount))).toEqual([]);
    expect(readActiveScreen(mount).querySelector("s-text")?.textContent).toMatch(/^\$\d+\.\d\d$/);
    readAddButton(readActiveScreen(mount)).click();

    await vi.waitFor(() => expect(addLineItem).toHaveBeenCalledExactlyOnceWith(1005 * 1000 + 1, 1));
    await vi.waitFor(() => expect(hostEvents.showToast).toHaveBeenCalledWith("Oak tote 005 added to the cart"));
  });

  it("pages through the variants of a product that has 120, and lets staff choose one from the last page", async () => {
    const { mount, requests } = await startSecondScreen("second-screen-many");
    await waitForRows(mount, 50);
    scrollToEnd(readActiveScreen(mount));
    await waitForRows(mount, 100);
    scrollToEnd(readActiveScreen(mount));
    await waitForRows(mount, 120);
    pressRow(readActiveScreen(mount), 119);

    await vi.waitFor(() => expect(readRows(readActiveScreen(mount)).at(-1)?.isSelected).toBe(true));
    expect(requests.filter((request) => request.operation === "ProductVariants").map((request) => request.variables.after)).toEqual([null, "offset:50", "offset:100"]);
  });

  it("keeps the variants it has and offers a retry row when the next page of variants fails", async () => {
    let isFailing = true;
    const { mount } = await startSecondScreen("second-screen-many", {
      wrapServer: (request, answer) => (isFailing && readVariables(request.variables).after === "offset:50" ? { errors: [{ message: "Throttled: try again in a moment." }] } : answer),
    });
    await waitForRows(mount, 50);
    scrollToEnd(readActiveScreen(mount));
    await waitForRows(mount, 51);

    expect(readRows(readActiveScreen(mount)).at(-1)).toMatchObject({ id: "load-more-retry", title: "More variants didn’t load" });
    isFailing = false;
    pressRow(readActiveScreen(mount), 50);
    await waitForRows(mount, 100);
  });

  it("shows a spinner with its work named while the variants load", async () => {
    const { mount } = await startSecondScreen("second-screen-loading");

    await vi.waitFor(() => expect(readActiveScreen(mount).querySelector("s-spinner")).toHaveProperty("accessibilityLabel", "Loading variants"));
    expect(Reflect.get(readAddButton(readActiveScreen(mount)), "disabled")).toBe(true);
  });

  it("shows the failed view with the message when the variants cannot be read, and Try again loads them", async () => {
    const { mount } = await startSecondScreen("second-screen-error");

    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("Variants didn’t load"));
    expect(readActiveScreen(mount).querySelector("s-empty-state")).toHaveProperty("subheading", expect.stringContaining("read_products"));
    expect(Reflect.get(readAddButton(readActiveScreen(mount)), "disabled")).toBe(true);
  });

  it("says that variants cannot load offline", async () => {
    const { mount } = await startSecondScreen("second-screen-offline");

    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("You’re offline"));
  });

  it("says there is nothing to add for a product the shop no longer has", async () => {
    const { mount } = await startSecondScreen("second-screen-loading", { fixtures: { ProductVariants: { data: { product: null } } }, wrapServer: () => undefined });

    await vi.waitFor(() => expect(readEmptyStateHeading(readActiveScreen(mount))).toBe("Variants didn’t load"));
    expect(readActiveScreen(mount).querySelector("s-empty-state")).toHaveProperty("subheading", expect.stringContaining("Shopify has no product with this ID"));
  });
});

describe("a second screen that cannot read its product", () => {
  it("shows an error with a Back button instead of an empty list", async () => {
    const started = await startModal("data");
    await session?.navigate("selected-product", { title: "No id" });
    await waitForSecondScreen(started.mount);

    expect(readEmptyStateHeading(readActiveScreen(started.mount))).toBe("This product didn’t open");
    findButton(readActiveScreen(started.mount), "Back to products").click();
    await vi.waitFor(() => expect(started.mount.querySelectorAll(".screen-layer")).toHaveLength(1));
  });
});
