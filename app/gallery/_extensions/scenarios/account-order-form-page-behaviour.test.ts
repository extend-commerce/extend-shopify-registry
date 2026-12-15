// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, inject, it, vi } from "vitest";

import type { AppServerAnswer, AppServerRequest } from "../apis/extension-fetch-stand-in";
import type { ExtensionHostEvents } from "../apis/extension-stand-in-settings";
import { defineExtensionElements } from "../elements/define-extension-elements";
import { createExtensionSession, type ExtensionSession } from "../runtime/extension-preview-session";
import { ACCOUNT_ORDER_FORM_PAGE_SCENARIO } from "./account-order-form-page-scenario";
import { resolveExtensionRun, type ResolvedExtensionRun } from "./extension-scenario";

// The global setup bundles every template with the real build script. These tests run the unmodified
// ReturnRequestPage.tsx bundle against the scenario's stand-ins.
const entryBaseUrl = inject("extensionFixtureBundleUrls")[ACCOUNT_ORDER_FORM_PAGE_SCENARIO.name];
const [PAGE_TARGET] = ACCOUNT_ORDER_FORM_PAGE_SCENARIO.targets;
const RETURNS_ROUTE = "POST https://app.example.com/returns";
const AFTER_PAINT_WAIT_MS = 120;
const TOTE_LINE = "gid://shopify/LineItem/1";
const MUG_LINE = "gid://shopify/LineItem/2";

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
  requests: AppServerRequest[];
  /** What the app server answers. A test changes an entry to change what the next request gets. */
  appServer: Record<string, AppServerAnswer>;
}

async function startPage(stateKey: string): Promise<Started> {
  if (!entryBaseUrl || !PAGE_TARGET) throw new Error("The global setup built no bundle for the return request page.");
  const requests: AppServerRequest[] = [];
  const hostEvents: ExtensionHostEvents = { showToast: vi.fn(() => () => {}), closeModal: vi.fn(), navigate: vi.fn() };
  const resolved = resolveExtensionRun(ACCOUNT_ORDER_FORM_PAGE_SCENARIO, stateKey);
  const appServer: Record<string, AppServerAnswer> = { ...resolved.fetch.appServer };
  const run: ResolvedExtensionRun = { ...resolved, fetch: { ...resolved.fetch, appServer, onAppServerRequest: (request) => requests.push(request) } };
  session = createExtensionSession({ scope: window, run, hostEvents, entryBaseUrl, loadModule: (url) => import(/* @vite-ignore */ url) });
  const mount = document.createElement("div");
  document.body.append(mount);
  await session.runTarget(PAGE_TARGET, mount);
  return { mount, requests, appServer };
}

function readProp(element: Element, name: string): string | null {
  const value: unknown = Reflect.get(element, name);
  return typeof value === "string" ? value : element.getAttribute(name);
}

function requireElement(mount: ParentNode, selector: string): HTMLElement {
  const element = mount.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Nothing matches ${selector}`);
  return element;
}

function findByProp(mount: ParentNode, tag: string, name: string, value: string): HTMLElement {
  const element = [...mount.querySelectorAll<HTMLElement>(tag)].find((candidate) => readProp(candidate, name) === value);
  if (!element) throw new Error(`No ${tag} has ${name} ${value}`);
  return element;
}

function findReasonSelect(mount: ParentNode): HTMLElement {
  return findByProp(mount, "s-select", "label", "Reason for the return");
}

function findButton(mount: ParentNode, label: string): HTMLElement {
  const button = [...mount.querySelectorAll<HTMLElement>("s-button")].find((candidate) => candidate.textContent?.trim() === label);
  if (!button) throw new Error(`No button says ${label}`);
  return button;
}

async function waitForForm(mount: ParentNode): Promise<void> {
  await vi.waitFor(() => expect(mount.querySelector("s-form")).not.toBeNull());
}

/** Lets the page draw what the last change set, so the next press sees it, as a customer's next press would. */
async function settle(): Promise<void> {
  if (vi.isFakeTimers()) await vi.advanceTimersByTimeAsync(0);
  else await new Promise((resolve) => setTimeout(resolve, 0));
}

/** What a customer does with the real controls: the choice list takes the chosen line ids and tells the page. */
async function chooseItems(mount: ParentNode, lineIds: string[]): Promise<void> {
  const list = requireElement(mount, "s-choice-list");
  Reflect.set(list, "values", lineIds);
  list.dispatchEvent(new Event("change"));
  await settle();
}

async function chooseReason(mount: ParentNode, reason: string): Promise<void> {
  const select = findReasonSelect(mount);
  Reflect.set(select, "value", reason);
  select.dispatchEvent(new Event("change"));
  await settle();
}

async function typeDetails(mount: ParentNode, text: string): Promise<void> {
  const field = requireElement(mount, "s-text-area");
  Reflect.set(field, "value", text);
  field.dispatchEvent(new Event("input"));
  await settle();
}

function readBanner(mount: ParentNode): { heading: string | null; body: string } | undefined {
  const banner = mount.querySelector("s-banner");
  return banner ? { heading: readProp(banner, "heading"), body: banner.textContent ?? "" } : undefined;
}

describe("the return request page with an order", () => {
  it("names the order in the heading and lists every line of the order as a choice", async () => {
    const { mount } = await startPage("ready");
    await waitForForm(mount);

    expect(readProp(requireElement(mount, "s-page"), "heading")).toBe("Return items from #1042");
    expect([...mount.querySelectorAll("s-choice")].map((choice) => readProp(choice, "value"))).toEqual([TOTE_LINE, MUG_LINE, "gid://shopify/LineItem/3", "gid://shopify/LineItem/4"]);
  });

  it("offers a quantity only for a line of two or more, up to what was ordered", async () => {
    const { mount } = await startPage("ready");
    await waitForForm(mount);

    const quantitySelects = [...mount.querySelectorAll("s-choice > s-select")];
    expect(quantitySelects).toHaveLength(2);
    expect([...(quantitySelects[0]?.querySelectorAll("s-option") ?? [])].map((option) => option.textContent)).toEqual(["1", "2", "3"]);
  });

  it("has one submit button and a breadcrumb back to the orders", async () => {
    const { mount } = await startPage("ready");
    await waitForForm(mount);

    const submitButtons = [...mount.querySelectorAll("s-button")].filter((button) => readProp(button, "type") === "submit");
    expect(submitButtons.map((button) => button.textContent)).toEqual(["Send return request"]);
    expect(readProp(requireElement(mount, "s-button[slot=breadcrumb-actions]"), "href")).toBe("shopify:customer-account/orders");
  });

  it("waits for the order and shows skeleton rows under a loading heading", async () => {
    const { mount } = await startPage("loading");

    expect(readProp(requireElement(mount, "s-page"), "heading")).toBe("Loading your order");
    expect(mount.querySelectorAll("s-skeleton-paragraph").length).toBeGreaterThan(0);
    expect(mount.querySelector("s-form")).toBeNull();
  });

  it("says there is nothing to return for a canceled order, with a way back and no form", async () => {
    const { mount } = await startPage("cancelled");

    expect(readProp(requireElement(mount, "s-section"), "heading")).toBe("Nothing to return from #1042");
    expect(mount.textContent).toContain("This order was canceled");
    expect(mount.querySelector("s-form")).toBeNull();
    expect(readProp(findButton(mount, "Back to orders"), "href")).toBe("shopify:customer-account/orders");
  });

  it("says there is nothing to return for an order with no items", async () => {
    const { mount } = await startPage("no-items");

    expect(mount.textContent).toContain("This order has no items");
    expect(mount.querySelector("s-form")).toBeNull();
  });
});

describe("checking the form", () => {
  it("sends nothing and puts an error on each field that is empty", async () => {
    const { mount, requests } = await startPage("ready");
    await waitForForm(mount);
    findButton(mount, "Send return request").click();

    await vi.waitFor(() => expect(readProp(requireElement(mount, "s-choice-list"), "error")).toBe("Choose at least one item to return"));
    expect(readProp(findReasonSelect(mount), "error")).toBe("Choose a reason");
    expect(requests).toEqual([]);
  });

  it("clears the item error once an item is chosen and the form is checked again, and keeps the reason error", async () => {
    const { mount, requests } = await startPage("ready");
    await waitForForm(mount);
    findButton(mount, "Send return request").click();
    await vi.waitFor(() => expect(readProp(requireElement(mount, "s-choice-list"), "error")).not.toBeNull());
    await chooseItems(mount, [TOTE_LINE]);
    findButton(mount, "Send return request").click();

    await vi.waitFor(() => expect(readProp(requireElement(mount, "s-choice-list"), "error") ?? "").toBe(""));
    expect(readProp(findReasonSelect(mount), "error")).toBe("Choose a reason");
    expect(requests).toEqual([]);
  });
});

describe("sending the return request", () => {
  async function fillAndSend(mount: ParentNode): Promise<void> {
    await waitForForm(mount);
    await chooseItems(mount, [TOTE_LINE, MUG_LINE]);
    const quantity = requireElement(findByProp(mount, "s-choice", "value", MUG_LINE), "s-select");
    Reflect.set(quantity, "value", "2");
    quantity.dispatchEvent(new Event("change"));
    await settle();
    await chooseReason(mount, "damaged");
    await typeDetails(mount, "  The handle snapped on day one  ");
    findButton(mount, "Send return request").click();
  }

  it("sends the order, the lines with their quantities, the reason and the trimmed details with the session token, then shows the request number and a way back", async () => {
    const { mount, requests } = await startPage("ready");
    const fetchSpy = vi.spyOn(window, "fetch");
    await fillAndSend(mount);
    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("Return request sent for #1042"));

    expect(requests).toEqual([
      {
        method: "POST",
        url: "https://app.example.com/returns",
        body: JSON.stringify({
          orderId: "gid://shopify/Order/5001",
          reason: "damaged",
          details: "The handle snapped on day one",
          items: [{ lineId: TOTE_LINE, quantity: 1 }, { lineId: MUG_LINE, quantity: 2 }],
        }),
      },
    ]);
    const headers = new Headers(fetchSpy.mock.calls[0]?.[1]?.headers);
    expect(headers.get("Authorization")).toBe("Bearer preview-session-token");
    expect(headers.get("Idempotency-Key")).toContain("gid://shopify/Order/5001");
    expect(readBanner(mount)?.body).toContain("Request number R-1042-1");
    expect(readProp(findButton(mount, "Back to orders"), "href")).toBe("shopify:customer-account/orders");
    expect(mount.querySelector("s-form")).toBeNull();
  });

  it("sends the whole line when no quantity was changed", async () => {
    const { mount, requests } = await startPage("ready");
    await waitForForm(mount);
    await chooseItems(mount, [MUG_LINE]);
    await chooseReason(mount, "other");
    findButton(mount, "Send return request").click();
    await vi.waitFor(() => expect(requests).toHaveLength(1));

    expect(JSON.parse(requests[0]?.body ?? "{}")).toMatchObject({ items: [{ lineId: MUG_LINE, quantity: 3 }], details: "" });
  });

  it("puts the button into loading and turns the fields off while the request runs, so a second press sends nothing", async () => {
    const { mount, requests, appServer } = await startPage("ready");
    appServer[RETURNS_ROUTE] = { delayMs: 200, body: { reference: "R-1" } };
    await fillAndSend(mount);
    await vi.waitFor(() => expect(Reflect.get(findButton(mount, "Send return request"), "loading")).toBe(true));
    findButton(mount, "Send return request").click();

    expect(Reflect.get(requireElement(mount, "s-choice-list"), "disabled")).toBe(true);
    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("Return request sent for #1042"));
    expect(requests).toHaveLength(1);
  });

  it("says the request did not finish and may have been sent when the server fails, never in the server's words, and keeps what was typed", async () => {
    const { mount } = await startPage("send-fails");
    await fillAndSend(mount);
    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("Your return request didn’t finish"));

    expect(readProp(requireElement(mount, "s-banner"), "tone")).toBe("critical");
    expect(readBanner(mount)?.body).toBe("It may have been sent. Check your email for a confirmation before you send it again");
    expect(mount.textContent).not.toContain("Busy");
    expect(readProp(requireElement(mount, "s-text-area"), "value")).toBe("  The handle snapped on day one  ");
    expect(Reflect.get(requireElement(mount, "s-choice-list"), "values")).toEqual([TOTE_LINE, MUG_LINE]);
  });

  it("says the request did not finish when the connection drops", async () => {
    const { mount } = await startPage("offline");
    await fillAndSend(mount);
    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("Your return request didn’t finish"));

    expect(mount.textContent).not.toContain("Failed to fetch");
  });

  it("says the request did not finish, and not that nothing was sent, when the server answers after 10 seconds", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await startPage("send-slow");
    await vi.advanceTimersByTimeAsync(200);
    await fillAndSend(mount);
    await vi.advanceTimersByTimeAsync(10_500);

    expect(readBanner(mount)?.heading).toBe("Your return request didn’t finish");
    expect(readBanner(mount)?.body).not.toMatch(/not sent|wasn’t sent|nothing was sent/i);
  });

  it("sends the same Idempotency-Key when the form is sent again unchanged, and a new one after an edit", async () => {
    const { mount, appServer } = await startPage("send-fails");
    const fetchSpy = vi.spyOn(window, "fetch");
    await fillAndSend(mount);
    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("Your return request didn’t finish"));
    findButton(mount, "Send return request").click();
    await vi.waitFor(() => expect(fetchSpy.mock.calls).toHaveLength(2));
    await vi.waitFor(() => expect(Reflect.get(findButton(mount, "Send return request"), "loading")).not.toBe(true));
    await typeDetails(mount, "The handle snapped on day two");
    appServer[RETURNS_ROUTE] = { body: { reference: "R-2" } };
    findButton(mount, "Send return request").click();
    await vi.waitFor(() => expect(fetchSpy.mock.calls).toHaveLength(3));

    const keys = fetchSpy.mock.calls.map(([, init]) => new Headers(init?.headers).get("Idempotency-Key"));
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it("lets a retry that works replace the failure with the sent page", async () => {
    const { mount, appServer } = await startPage("send-fails");
    await fillAndSend(mount);
    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("Your return request didn’t finish"));
    appServer[RETURNS_ROUTE] = { body: { reference: "R-3" } };
    findButton(mount, "Send return request").click();

    await vi.waitFor(() => expect(readBanner(mount)?.heading).toBe("Return request sent for #1042"));
  });
});

describe("the return request page at its worst", () => {
  it("lists every line of a long order, with a very long title, without dropping one", async () => {
    const { mount } = await startPage("worst-case");
    await waitForForm(mount);

    expect(mount.querySelectorAll("s-choice")).toHaveLength(14);
    expect(mount.textContent).toContain("Hand-dyed indigo linen tablecloth");
  });
});
