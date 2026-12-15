// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, inject, it, vi } from "vitest";

import { CHECKOUT_FIXTURE_SCENARIO, ORDER_ACTION_FIXTURE_SCENARIO, ORDER_STATUS_FIXTURE_SCENARIO, PROFILE_FIXTURE_SCENARIO, THANK_YOU_FIXTURE_SCENARIO } from "@/tests/fixtures/extension-scenarios";

import type { AppServerRequest } from "../apis/extension-fetch-stand-in";
import type { ExtensionHostEvents } from "../apis/extension-stand-in-settings";
import type { SummaryView } from "../apis/summary-source";
import { defineExtensionElements } from "../elements/define-extension-elements";
import { resolveExtensionRun, type ExtensionScenario } from "../scenarios/extension-scenario";
import { createExtensionSession, type ExtensionSession } from "./extension-preview-session";

// The global setup builds the throwaway extensions with the real build script. The tests run those bundles unmodified.
const bundleUrls = inject("extensionFixtureBundleUrls");
let session: ExtensionSession | undefined;

beforeAll(() => defineExtensionElements());

afterEach(() => {
  session?.dispose();
  session = undefined;
  document.body.replaceChildren();
  vi.useRealTimers();
});

function createHostEvents(): ExtensionHostEvents {
  return { showToast: vi.fn(() => () => {}), closeModal: vi.fn(), navigate: vi.fn() };
}

async function start(scenario: ExtensionScenario, stateKey: string, onAppServerRequest?: (request: AppServerRequest) => void): Promise<{ mount: HTMLElement; hostEvents: ExtensionHostEvents }> {
  const baseUrl = bundleUrls[scenario.name];
  if (!baseUrl) throw new Error(`The global setup built no bundle for ${scenario.name}.`);
  const hostEvents = createHostEvents();
  const run = resolveExtensionRun(scenario, stateKey);
  session = createExtensionSession({ scope: window, run: { ...run, fetch: { ...run.fetch, onAppServerRequest } }, hostEvents, entryBaseUrl: baseUrl, loadModule: (url) => import(/* @vite-ignore */ url) });
  const mount = document.createElement("div");
  document.body.append(mount);
  await session.runTarget(scenario.targets[0], mount);
  return { mount, hostEvents };
}

function findButton(mount: ParentNode, label: string): HTMLElement {
  const button = [...mount.querySelectorAll<HTMLElement>("s-button")].find((candidate) => candidate.textContent?.includes(label));
  if (!button) throw new Error(`No button says ${label}`);
  return button;
}

function readText(mount: ParentNode, testId: string): string | null | undefined {
  return mount.querySelector(`[data-testid="${testId}"]`)?.textContent;
}

describe("a checkout block, run from its unmodified source", () => {
  it("draws into the host mount with its text from the locale file, and follows the cart", async () => {
    const { mount } = await start(CHECKOUT_FIXTURE_SCENARIO, "ready");
    expect(readText(mount, "item-count")).toBe("4 items in your order");
    expect(document.body.querySelector(":scope > s-stack")).toBeNull();
  });

  it("adds a line, shows the new count and tells the host's own summary", async () => {
    const { mount } = await start(CHECKOUT_FIXTURE_SCENARIO, "ready");
    const views: SummaryView[] = [];
    session?.watchSummary((view) => views.push(view));
    findButton(mount, "Add a beeswax wrap").click();
    await vi.waitFor(() => expect(readText(mount, "item-count")).toBe("5 items in your order"));
    expect(views.at(-1)?.lines).toHaveLength(4);
    expect(views.at(-1)?.subtotalAmount.amount).toBe(130);
  });

  it("shows an error the buyer can act on when the change resolves with type error", async () => {
    const { mount } = await start(CHECKOUT_FIXTURE_SCENARIO, "add-fails");
    findButton(mount, "Add a beeswax wrap").click();
    await vi.waitFor(() => expect(mount.querySelector("s-banner")?.textContent).toContain("We couldn't add that"));
    expect(mount.textContent).not.toContain("Inventory check failed");
    expect(readText(mount, "item-count")).toBe("4 items in your order");
  });

  it("offers no add button when the instructions say the buyer cannot add", async () => {
    const { mount } = await start(CHECKOUT_FIXTURE_SCENARIO, "not-allowed");
    expect(mount.textContent).toContain("Adding items is not available at this step");
    expect([...mount.querySelectorAll("s-button")]).toHaveLength(0);
  });

  it("says it did not finish when a write answers after the 10 second timeout, and the late write still lands", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { mount } = await start(CHECKOUT_FIXTURE_SCENARIO, "late");
    findButton(mount, "Save a delivery note").click();
    await vi.advanceTimersByTimeAsync(10_100);
    expect(mount.querySelector("s-banner")?.textContent).toContain("can't say whether your note was saved");
    expect(readText(mount, "note")).toBe("No delivery note yet");
    await vi.advanceTimersByTimeAsync(1_500);
    expect(readText(mount, "note")).toBe("Leave with the neighbour at number 12");
  });
});

describe("a thank-you block, run from its unmodified source", () => {
  it("sends the survey to the app server with the session token and the order id, then says thanks", async () => {
    const requests: AppServerRequest[] = [];
    const { mount } = await start(THANK_YOU_FIXTURE_SCENARIO, "ready", (request) => requests.push(request));
    expect(mount.querySelector("s-heading")?.textContent).toBe("How was ordering, order 1042?");
    findButton(mount, "Send 5 out of 5").click();
    await vi.waitFor(() => expect(mount.querySelector("s-banner")?.textContent).toContain("Thanks for the feedback"));
    expect(requests).toEqual([{ method: "POST", url: "https://app.example.com/survey", body: JSON.stringify({ orderId: "gid://shopify/Order/5001", score: 5 }) }]);
  });

  it("says it could not send, and keeps the button, when the server fails", async () => {
    const { mount } = await start(THANK_YOU_FIXTURE_SCENARIO, "server-error");
    findButton(mount, "Send 5 out of 5").click();
    await vi.waitFor(() => expect(mount.querySelector("s-banner")?.textContent).toContain("We couldn't send that"));
    expect(findButton(mount, "Send 5 out of 5")).toBeTruthy();
  });

  it("says it could not send when the connection drops", async () => {
    const { mount } = await start(THANK_YOU_FIXTURE_SCENARIO, "offline");
    findButton(mount, "Send 5 out of 5").click();
    await vi.waitFor(() => expect(mount.querySelector("s-banner")?.textContent).toContain("We couldn't send that"));
  });
});

describe("an order status block, run from its unmodified source", () => {
  it("shows the shipment status from the Customer Account API fixture", async () => {
    const { mount } = await start(ORDER_STATUS_FIXTURE_SCENARIO, "ready");
    await vi.waitFor(() => expect(mount.textContent).toContain("Latest shipment status: Out for delivery"));
    expect(mount.querySelector("s-banner")?.getAttribute("heading") ?? Reflect.get(mount.querySelector("s-banner") ?? {}, "heading")).toBe("Where order #1042 is");
  });

  it("draws nothing when there is no shipment, so no empty card is left", async () => {
    const { mount } = await start(ORDER_STATUS_FIXTURE_SCENARIO, "nothing-to-say");
    await vi.waitFor(() => expect(mount.querySelector("s-skeleton-paragraph")).toBeNull());
    expect(mount.querySelector("s-banner")).toBeNull();
  });

  it("shows a skeleton while loading and a banner when the lookup fails", async () => {
    const loading = await start(ORDER_STATUS_FIXTURE_SCENARIO, "slow");
    expect(loading.mount.querySelector("s-skeleton-paragraph")).not.toBeNull();
    session?.dispose();
    document.body.replaceChildren();
    const { mount } = await start(ORDER_STATUS_FIXTURE_SCENARIO, "failed");
    await vi.waitFor(() => expect(mount.querySelector("s-banner")?.textContent).toContain("We couldn't load the shipment status"));
  });
});

describe("a profile block, run from its unmodified source", () => {
  it("draws its section and a link to the full page", async () => {
    const { mount } = await start(PROFILE_FIXTURE_SCENARIO, "ready");
    expect(mount.querySelector("s-section")).not.toBeNull();
    expect(findButton(mount, "Open your wishlist").getAttribute("href")).toBe("extension:wishlist/");
  });
});

describe("the session", () => {
  it("takes its globals off the page when it is disposed", async () => {
    await start(CHECKOUT_FIXTURE_SCENARIO, "ready");
    expect(Reflect.has(window, "shopify")).toBe(true);
    session?.dispose();
    session = undefined;
    expect(Reflect.has(window, "shopify")).toBe(false);
  });

  it("draws two targets in the order they were asked for, so the one asked for last is the current target however fast each bundle loads", async () => {
    const run = resolveExtensionRun(ORDER_ACTION_FIXTURE_SCENARIO, "ready");
    const baseUrl = bundleUrls[ORDER_ACTION_FIXTURE_SCENARIO.name];
    const [menuItem, modal] = ORDER_ACTION_FIXTURE_SCENARIO.targets;
    if (!baseUrl || !menuItem || !modal) throw new Error("The order action fixture needs a bundle and two targets.");
    // The first target's bundle is the slow one, which is the order that used to leave `close()` unavailable to the modal.
    const loadModule = async (url: string) => {
      if (url.endsWith(`${menuItem.module}.js`)) await new Promise((resolve) => setTimeout(resolve, 50));
      return import(/* @vite-ignore */ url);
    };
    session = createExtensionSession({ scope: window, run, hostEvents: createHostEvents(), entryBaseUrl: baseUrl, loadModule });
    const menuMount = document.createElement("div");
    const modalMount = document.createElement("div");
    document.body.append(menuMount, modalMount);

    await Promise.all([session.runTarget(menuItem, menuMount), session.runTarget(modal, modalMount)]);

    expect(Reflect.get(Object(Reflect.get(window, "shopify")), "extension").target).toBe(modal.target);
    expect(Reflect.get(Object(Reflect.get(window, "shopify")), "close")).toBeTypeOf("function");
  });

  it("rejects with the extension's own error when it needs a member nobody drew", async () => {
    const hostEvents = createHostEvents();
    const run = resolveExtensionRun(CHECKOUT_FIXTURE_SCENARIO, "ready");
    session = createExtensionSession({ scope: window, run, hostEvents, entryBaseUrl: bundleUrls[CHECKOUT_FIXTURE_SCENARIO.name], loadModule: async () => ({ default: () => Reflect.get(Object(Reflect.get(window, "shopify")), "analytics") }) });
    await expect(session.runTarget(CHECKOUT_FIXTURE_SCENARIO.targets[0], document.body)).rejects.toThrow("shopify.analytics is not drawn");
  });
});
