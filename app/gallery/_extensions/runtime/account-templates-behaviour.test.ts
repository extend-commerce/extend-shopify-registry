// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, inject, it, vi } from "vitest";

import type { AppServerAnswer, AppServerRequest } from "../apis/extension-fetch-stand-in";
import type { ExtensionHostEvents } from "../apis/extension-stand-in-settings";
import { defineExtensionElements } from "../elements/define-extension-elements";
import { ACCOUNT_ORDER_ACTION_SCENARIO } from "../scenarios/account-order-action-scenario";
import { ACCOUNT_ORDER_STATUS_BLOCK_SCENARIO } from "../scenarios/account-order-status-block-scenario";
import { ACCOUNT_PROFILE_BLOCK_SCENARIO } from "../scenarios/account-profile-block-scenario";
import { resolveExtensionRun, type ExtensionScenario } from "../scenarios/extension-scenario";
import { createExtensionSession, type ExtensionSession } from "./extension-preview-session";

// The global setup bundles every template with the real build script. These tests run those bundles unmodified.
const bundleUrls = inject("extensionFixtureBundleUrls");
const REQUEST_TIMEOUT_MS = 10_000;
const PREACT_EFFECT_DELAY_MS = 200;
const LOYALTY_ROUTE = "POST https://app.example.com/order-loyalty";
const INVOICE_ROUTE = "POST https://app.example.com/invoice-requests";
let session: ExtensionSession | undefined;

beforeAll(() => defineExtensionElements());

afterEach(() => {
  session?.dispose();
  session = undefined;
  document.body.replaceChildren();
  vi.useRealTimers();
});

type Started = { mount: HTMLElement; hostEvents: ExtensionHostEvents; requests: AppServerRequest[] };

function createHostEvents(): ExtensionHostEvents {
  return { showToast: vi.fn(() => () => {}), closeModal: vi.fn(), navigate: vi.fn() };
}

type StartOptions = { targetIndex?: number; appServer?: Readonly<Record<string, AppServerAnswer>> };

async function start(scenario: ExtensionScenario, stateKey: string, { targetIndex = 0, appServer }: StartOptions = {}): Promise<Started> {
  const baseUrl = bundleUrls[scenario.name];
  if (!baseUrl) throw new Error(`The global setup built no bundle for ${scenario.name}.`);
  const target = scenario.targets[targetIndex];
  if (!target) throw new Error(`${scenario.name} has no target ${targetIndex}.`);
  const hostEvents = createHostEvents();
  const requests: AppServerRequest[] = [];
  const run = resolveExtensionRun(scenario, stateKey);
  const fetch = { ...run.fetch, appServer: appServer ?? run.fetch.appServer, onAppServerRequest: (request: AppServerRequest) => requests.push(request) };
  session = createExtensionSession({ scope: window, run: { ...run, fetch }, hostEvents, entryBaseUrl: baseUrl, loadModule: (url) => import(/* @vite-ignore */ url) });
  const mount = document.createElement("div");
  document.body.append(mount);
  await session.runTarget(target, mount);
  return { mount, hostEvents, requests };
}

function readProp(element: Element | null, name: string): unknown {
  if (!element) return undefined;
  return element.getAttribute(name) ?? Reflect.get(element, name);
}

function findButton(mount: ParentNode, label: string): HTMLElement {
  const button = [...mount.querySelectorAll<HTMLElement>("s-button")].find((candidate) => candidate.textContent?.includes(label));
  if (!button) throw new Error(`No button says ${label}`);
  return button;
}

describe("the order status block, run from its unmodified source", () => {
  const scenario = ACCOUNT_ORDER_STATUS_BLOCK_SCENARIO;

  it("shows the points, the balance and the tier that the app's server answers with", async () => {
    const { mount } = await start(scenario, "earned");
    await vi.waitFor(() => expect(readProp(mount.querySelector("s-banner"), "heading")).toBe("You earned 240 points from this order"));
    expect(mount.textContent).toContain("Your balance is 1,860 points");
    expect(mount.textContent).toContain("Your tier is Gold");
  });

  it("asks the app's server for this order, once", async () => {
    const { mount, requests } = await start(scenario, "earned");
    await vi.waitFor(() => expect(mount.querySelector("s-banner")).not.toBeNull());
    expect(requests).toEqual([{ method: "POST", url: "https://app.example.com/order-loyalty", body: JSON.stringify({ orderId: "gid://shopify/Order/5001" }) }]);
  });

  it("reads right for one point, and leaves the tier out when there is none", async () => {
    const { mount } = await start(scenario, "one-point");
    await vi.waitFor(() => expect(readProp(mount.querySelector("s-banner"), "heading")).toBe("You earned 1 point from this order"));
    expect(mount.textContent).toContain("Your balance is 1 point");
    expect(mount.textContent).not.toContain("Your tier");
  });

  it("holds the space with a skeleton while the answer is on its way", async () => {
    const { mount } = await start(scenario, "loading");
    expect(mount.querySelector("s-skeleton-paragraph")).not.toBeNull();
    expect(mount.querySelector("s-banner")).toBeNull();
  });

  it("draws nothing when the order earned nothing, so no empty card is left", async () => {
    const { mount } = await start(scenario, "empty");
    await vi.waitFor(() => expect(mount.querySelector("s-skeleton-paragraph")).toBeNull());
    expect(mount.querySelector("s-banner")).toBeNull();
    expect(mount.textContent).toBe("");
  });

  it.each(["error", "offline"])("says the points did not load in the %s state, without the server's own words", async (stateKey) => {
    const { mount } = await start(scenario, stateKey);
    await vi.waitFor(() => expect(readProp(mount.querySelector("s-banner"), "heading")).toBe("Points for this order didn’t load"));
    expect(mount.textContent).toContain("Check your connection, then try again");
    expect(mount.textContent).not.toMatch(/Busy|Failed to fetch|503/);
  });

  it("gives up after 10 seconds and says the points did not load", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await start(scenario, "loading");
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS - 100);
    expect(mount.querySelector("s-skeleton-paragraph")).not.toBeNull();
    await vi.advanceTimersByTimeAsync(200);
    expect(readProp(mount.querySelector("s-banner"), "heading")).toBe("Points for this order didn’t load");
  });

  it("asks again when the customer presses Try again, and shows what the second answer says", async () => {
    const answers: AppServerAnswer[] = [{ status: 503, body: {} }, { body: { pointsEarned: 90, balance: 90, tier: null } }];
    const { mount, requests } = await start(scenario, "earned", { appServer: answerInOrder(LOYALTY_ROUTE, answers) });
    await vi.waitFor(() => expect(readProp(mount.querySelector("s-banner"), "heading")).toBe("Points for this order didn’t load"));
    findButton(mount, "Try again").click();
    await vi.waitFor(() => expect(readProp(mount.querySelector("s-banner"), "heading")).toBe("You earned 90 points from this order"));
    expect(requests).toHaveLength(2);
  });

  it("never lets a late answer to an earlier try replace the newer one", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const answers: AppServerAnswer[] = [{ delayMs: 15_000, body: { pointsEarned: 5, balance: 5, tier: null } }, { body: { pointsEarned: 7, balance: 7, tier: null } }];
    const { mount } = await start(scenario, "earned", { appServer: answerInOrder(LOYALTY_ROUTE, answers) });
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 100);
    findButton(mount, "Try again").click();
    // Preact runs an effect on the next frame or after 100 ms, whichever comes first, and the fake clock has no frames.
    await vi.advanceTimersByTimeAsync(PREACT_EFFECT_DELAY_MS);
    expect(readProp(mount.querySelector("s-banner"), "heading")).toBe("You earned 7 points from this order");

    await vi.advanceTimersByTimeAsync(10_000);

    expect(readProp(mount.querySelector("s-banner"), "heading")).toBe("You earned 7 points from this order");
  });

  it("treats an answer in the wrong shape as a failure", async () => {
    const { mount } = await start(scenario, "earned", { appServer: { [LOYALTY_ROUTE]: { body: { pointsEarned: "lots" } } } });
    await vi.waitFor(() => expect(readProp(mount.querySelector("s-banner"), "heading")).toBe("Points for this order didn’t load"));
  });
});

/** An `appServer` table whose route gives the next answer each time the stand-in reads it. */
function answerInOrder(route: string, answers: readonly AppServerAnswer[]): Readonly<Record<string, AppServerAnswer>> {
  let next = 0;
  const table: Record<string, AppServerAnswer> = {};
  Object.defineProperty(table, route, {
    enumerable: true,
    get: () => answers[Math.min(next++, answers.length - 1)],
  });
  return table;
}

describe("the order action's menu item, run from its unmodified source", () => {
  it("is one button that names the action and has no href, so Shopify opens the modal", async () => {
    const { mount } = await start(ACCOUNT_ORDER_ACTION_SCENARIO, "button");
    const buttons = mount.querySelectorAll("s-button");

    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.textContent).toBe("Email invoice");
    expect(buttons[0]?.hasAttribute("href")).toBe(false);
    expect(Reflect.get(buttons[0] ?? {}, "href")).toBeFalsy();
  });
});

describe("the order action's modal, run from its unmodified source", () => {
  const scenario = ACCOUNT_ORDER_ACTION_SCENARIO;
  const startModal = (stateKey: string, options: StartOptions = {}) => start(scenario, stateKey, { ...options, targetIndex: 1 });

  it("shows which order the invoice is for before the customer confirms", async () => {
    const { mount } = await startModal("open");
    await vi.waitFor(() => expect(mount.textContent).toContain("Order #1042, placed Dec 1, 2026, total $116.00"));
    expect(readProp(mount.querySelector("s-customer-account-action"), "heading")).toBe("Email the invoice");
    expect(mount.textContent).toContain("We’ll email the invoice to the address on your account");
  });

  it("puts one primary action and Cancel in the slots of the action component", async () => {
    const { mount } = await startModal("open");

    expect(findButton(mount, "Email invoice").getAttribute("slot")).toBe("primary-action");
    expect(findButton(mount, "Cancel").getAttribute("slot")).toBe("secondary-actions");
  });

  it("holds the space for the order with a skeleton while it loads", async () => {
    const { mount } = await startModal("loading");

    expect(mount.querySelector("s-skeleton-paragraph")).not.toBeNull();
  });

  it("leaves the summary out when the order does not load, and still lets the customer ask for the invoice", async () => {
    const { mount, hostEvents, requests } = await startModal("no-summary");
    await vi.waitFor(() => expect(mount.querySelector("s-skeleton-paragraph")).toBeNull());
    expect(mount.textContent).not.toContain("Order #");
    findButton(mount, "Email invoice").click();
    await vi.waitFor(() => expect(hostEvents.closeModal).toHaveBeenCalled());
    expect(requests).toHaveLength(1);
  });

  it("sends the order and one request key to the app's server, then toasts and closes", async () => {
    const { mount, hostEvents, requests } = await startModal("open");
    await vi.waitFor(() => expect(mount.textContent).toContain("Order #1042"));
    findButton(mount, "Email invoice").click();
    await vi.waitFor(() => expect(hostEvents.closeModal).toHaveBeenCalledTimes(1));

    expect(hostEvents.showToast).toHaveBeenCalledWith("Invoice requested");
    expect(requests).toHaveLength(1);
    expect(JSON.parse(requests[0]?.body ?? "{}")).toEqual({ orderId: "gid://shopify/Order/5001", requestKey: expect.stringMatching(/^[0-9a-f-]{36}$/) });
  });

  it("sends one request when the button is pressed twice", async () => {
    const { mount, hostEvents, requests } = await startModal("open");
    const button = findButton(mount, "Email invoice");
    button.click();
    button.click();
    await vi.waitFor(() => expect(hostEvents.closeModal).toHaveBeenCalled());

    expect(requests).toHaveLength(1);
  });

  it.each(["send-fails", "offline"])("keeps the modal open and says the request did not finish in the %s state, without the server's own words", async (stateKey) => {
    const { mount, hostEvents } = await startModal(stateKey);
    findButton(mount, "Email invoice").click();
    await vi.waitFor(() => expect(readProp(mount.querySelector("s-banner"), "heading")).toBe("The invoice request didn’t finish"));

    expect(mount.textContent).toContain("If the invoice hasn’t arrived, send the request again");
    expect(mount.textContent).not.toMatch(/Busy|Failed to fetch|500/);
    expect(hostEvents.closeModal).not.toHaveBeenCalled();
    expect(hostEvents.showToast).not.toHaveBeenCalled();
    expect(mount.querySelector("s-banner")?.getAttribute("tone") ?? Reflect.get(mount.querySelector("s-banner") ?? {}, "tone")).toBe("critical");
  });

  it("says it did not finish after 10 seconds, and asking again sends the same request key", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount, hostEvents, requests } = await startModal("no-answer");
    findButton(mount, "Email invoice").click();
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 100);

    expect(readProp(mount.querySelector("s-banner"), "heading")).toBe("The invoice request didn’t finish");
    expect(hostEvents.closeModal).not.toHaveBeenCalled();
    findButton(mount, "Email invoice").click();
    await vi.advanceTimersByTimeAsync(10);

    const keys = requests.map((request) => JSON.parse(request.body ?? "{}").requestKey);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
  });

  it("closes without sending anything when the customer presses Cancel", async () => {
    const { mount, hostEvents, requests } = await startModal("open");
    findButton(mount, "Cancel").click();

    expect(hostEvents.closeModal).toHaveBeenCalledTimes(1);
    expect(requests).toEqual([]);
  });

  it("asks the app's server the same route in every state that sends", () => {
    expect(Object.keys(scenario.appServer)).toEqual([INVOICE_ROUTE]);
  });
});

describe("the profile block, run from its unmodified source", () => {
  it("shows a heading, one sentence and a link to the full-page extension", async () => {
    const { mount } = await start(ACCOUNT_PROFILE_BLOCK_SCENARIO, "ready");
    const link = mount.querySelector("s-link");

    expect(readProp(mount.querySelector("s-section"), "heading")).toBe("Your wishlist");
    expect(mount.textContent).toContain("Keep the things you want to come back to");
    expect(readProp(link, "href")).toBe("extension:wishlist/");
    expect(link?.textContent).toBe("Open your wishlist");
  });

  it("asks for nothing from a server, because it has nothing to load", async () => {
    const { requests } = await start(ACCOUNT_PROFILE_BLOCK_SCENARIO, "ready");

    expect(requests).toEqual([]);
  });
});
