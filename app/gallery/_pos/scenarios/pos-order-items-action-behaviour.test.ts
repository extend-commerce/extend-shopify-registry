// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, inject, it, vi } from "vitest";

import type { BackendRequest, BackendStandIn, GraphqlServer } from "../apis/fetch-stand-in";
import type { StandInHostEvents } from "../apis/stand-in-settings";
import { definePosElements } from "../elements/define-pos-elements";
import { createPreviewSession, type PreviewSession } from "../runtime/preview-session";
import { POS_ORDER_ITEMS_ACTION_SCENARIO } from "./pos-order-items-action-scenario";
import { createRepairBackend } from "./pos-order-items-server";
import { resolveScenarioRun } from "./pos-scenario";

// The global setup bundles every template with the real build script. These tests run the unmodified ActionModal.tsx
// bundle against an invented order and an invented app backend that checks the session token and the idempotency key.
const entryBaseUrl = new URL("../pos-order-items-action/", inject("posFixtureBundleUrl")).href;
const [, MODAL_TARGET] = POS_ORDER_ITEMS_ACTION_SCENARIO.targets;
let session: PreviewSession | undefined;

beforeAll(() => definePosElements());

afterEach(() => {
  vi.useRealTimers();
  session?.dispose();
  session = undefined;
  document.body.replaceChildren();
});

async function startModal(stateKey: string, backendOverride?: BackendStandIn, wrapServer?: (inner: GraphqlServer) => GraphqlServer): Promise<{ mount: HTMLElement; hostEvents: StandInHostEvents; requests: BackendRequest[] }> {
  const resolved = resolveScenarioRun(POS_ORDER_ITEMS_ACTION_SCENARIO, stateKey, "ipad");
  const backend = backendOverride ?? resolved.fetch.backend;
  if (!backend) throw new Error("The scenario has no backend.");
  const requests: BackendRequest[] = [];
  const hostEvents: StandInHostEvents = { presentModal: vi.fn(), showToast: vi.fn(), closeModal: vi.fn() };
  session = createPreviewSession({
    scope: window,
    run: {
      ...resolved,
      fetch: {
        ...resolved.fetch,
        server: wrapServer && resolved.fetch.server ? wrapServer(resolved.fetch.server) : resolved.fetch.server,
        backend: {
          ...backend,
          answer: (request) => {
            requests.push(request);
            return backend.answer(request);
          },
        },
      },
    },
    hostEvents,
    entryBaseUrl,
    loadModule: (url) => import(/* @vite-ignore */ url),
    onRunError: (error) => {
      throw error;
    },
  });
  const mount = document.createElement("div");
  document.body.append(mount);
  await session.runTarget(MODAL_TARGET, mount);
  return { mount, hostEvents, requests };
}

function readSwitches(mount: ParentNode): HTMLElement[] {
  return [...mount.querySelectorAll<HTMLElement>("s-switch")];
}

async function startReady(stateKey = "ready", backendOverride?: BackendStandIn, wrapServer?: (inner: GraphqlServer) => GraphqlServer) {
  const started = await startModal(stateKey, backendOverride, wrapServer);
  await vi.waitFor(() => expect(readSwitches(started.mount).length).toBeGreaterThan(0));
  return started;
}

function readSendButton(mount: ParentNode): HTMLElement {
  const button = mount.querySelector<HTMLElement>("s-button[slot=secondary-actions]");
  if (!button) throw new Error("No send button");
  return button;
}

function findSwitch(mount: ParentNode, name: string): HTMLElement {
  const found = readSwitches(mount).find((candidate) => Reflect.get(candidate, "label") === name);
  if (!found) throw new Error(`No switch is labelled ${name}`);
  return found;
}

function toggle(mount: ParentNode, name: string): void {
  findSwitch(mount, name).shadowRoot?.querySelector<HTMLInputElement>(".input")?.click();
}

function typeNote(mount: ParentNode, text: string): void {
  const control = mount.querySelector("s-text-area")?.shadowRoot?.querySelector<HTMLTextAreaElement>(".control");
  if (!control) throw new Error("No note control");
  control.value = text;
  control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
}

function typeQuantity(mount: ParentNode, text: string): void {
  const control = mount.querySelector("s-number-field")?.shadowRoot?.querySelector<HTMLInputElement>(".control");
  if (!control) throw new Error("No quantity control");
  control.value = text;
  control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
}

async function sendRepair(mount: ParentNode, names: string[], note = "Zip is stuck"): Promise<void> {
  for (const name of names) toggle(mount, name);
  typeNote(mount, note);
  await vi.waitFor(() => expect(readSendButton(mount)).toHaveProperty("disabled", false));
  readSendButton(mount).click();
}

function readBanner(mount: ParentNode): Element | null {
  return mount.querySelector("s-banner");
}

const OVERCOAT = "Wool overcoat, charcoal / M";
const BOOTS = "Leather ankle boots, tan / 42";
const TOTE = "Canvas tote, natural";

describe("loading the order", () => {
  it("lists every unit-bearing line and leaves out a refunded one", async () => {
    const { mount } = await startReady();

    expect(readSwitches(mount).map((line) => Reflect.get(line, "label"))).toEqual([OVERCOAT, BOOTS, TOTE, "Merino scarf, oat", "Zip hoodie, forest / L", "Linen shirt, white / S"]);
    expect(Reflect.get(findSwitch(mount, TOTE), "details")).toBe("Quantity 3");
    expect(readSendButton(mount)).toHaveProperty("disabled", true);
  });

  it("follows every page: an order with 60 lines, one of them refunded, shows 59", async () => {
    const { mount } = await startReady("worst-case");

    expect(readSwitches(mount)).toHaveLength(59);
    expect(Reflect.get(readSwitches(mount).at(-1) as Element, "label")).toContain("060");
  });

  it("says there is nothing to repair when every unit was refunded", async () => {
    const { mount } = await startModal("empty");

    await vi.waitFor(() => expect(mount.querySelector<HTMLElement>("s-empty-state")).not.toBeNull());
    expect(Reflect.get(mount.querySelector<HTMLElement>("s-empty-state") as Element, "heading")).toBe("Nothing to repair");
  });

  it("shows the reason and a Try again button when the load fails", async () => {
    const { mount } = await startModal("load-failed");

    await vi.waitFor(() => expect(Reflect.get(mount.querySelector<HTMLElement>("s-empty-state") ?? document.body, "heading")).toBe("The order’s items didn’t load"));
    expect(Reflect.get(mount.querySelector<HTMLElement>("s-empty-state") as Element, "subheading")).toContain("The orders service is down");
  });
});

describe("sending items for repair", () => {
  it("sends the lines, quantities and note with the session token and an idempotency key, then toasts and closes", async () => {
    const { mount, hostEvents, requests } = await startReady();

    toggle(mount, TOTE);
    await vi.waitFor(() => expect(mount.querySelector("s-number-field")).not.toBeNull());
    typeQuantity(mount, "2");
    await sendRepair(mount, [OVERCOAT]);

    await vi.waitFor(() => expect(hostEvents.closeModal).toHaveBeenCalled());
    expect(hostEvents.showToast).toHaveBeenCalledWith("3 items from order #1001 sent for repair");
    expect(requests).toHaveLength(1);
    expect(requests[0]?.headers.authorization).toBe("Bearer preview-session-token");
    expect(requests[0]?.headers["idempotency-key"]).toBeTruthy();
    expect(requests[0]?.body).toEqual({
      orderId: "gid://shopify/Order/5001",
      note: "Zip is stuck",
      items: [
        { lineItemId: "gid://shopify/LineItem/1", quantity: 1 },
        { lineItemId: "gid://shopify/LineItem/3", quantity: 2 },
      ],
    });
  });

  it("keeps Send off until a line, a valid quantity and a note are there", async () => {
    const { mount } = await startReady();

    toggle(mount, TOTE);
    await vi.waitFor(() => expect(mount.querySelector("s-number-field")).not.toBeNull());
    typeNote(mount, "Strap is torn");
    typeQuantity(mount, "9");
    await vi.waitFor(() => expect(Reflect.get(mount.querySelector("s-number-field") as Element, "error")).toBe("Enter a whole number from 1 to 3"));
    expect(readSendButton(mount)).toHaveProperty("disabled", true);
  });

  it("keeps the refused line selected with the app's reason, marks the sent one, and sends only the refused one next", async () => {
    const { mount, hostEvents, requests } = await startReady("some-refused");

    await sendRepair(mount, [OVERCOAT, BOOTS]);

    await vi.waitFor(() => expect(Reflect.get(readBanner(mount) ?? document.body, "heading")).toBe("Some items weren’t accepted"));
    expect(hostEvents.closeModal).not.toHaveBeenCalled();
    expect(readBanner(mount)?.textContent).toContain("1 of 2 sent");
    expect(Reflect.get(findSwitch(mount, OVERCOAT), "details")).toBe("Quantity 1. Sent for repair");
    expect(Reflect.get(findSwitch(mount, OVERCOAT), "disabled")).toBe(true);
    expect(Reflect.get(findSwitch(mount, BOOTS), "checked")).toBe(true);
    expect(Reflect.get(findSwitch(mount, BOOTS), "error")).toBe("Not accepted: This brand’s repairs are paused until January");

    await vi.waitFor(() => expect(readSendButton(mount)).toHaveProperty("disabled", false));
    readSendButton(mount).click();

    await vi.waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1]?.body).toMatchObject({ items: [{ lineItemId: "gid://shopify/LineItem/2", quantity: 1 }] });
    expect(requests[1]?.headers["idempotency-key"]).not.toBe(requests[0]?.headers["idempotency-key"]);
  });

  it("stays open and unlocked when the app refuses the request, and the next send is a new request", async () => {
    const { mount, hostEvents, requests } = await startReady("refused");

    await sendRepair(mount, [OVERCOAT]);

    await vi.waitFor(() => expect(Reflect.get(readBanner(mount) ?? document.body, "heading")).toBe("The app refused the request"));
    expect(readBanner(mount)?.textContent).toContain("Repairs aren’t open for this order yet");
    expect(hostEvents.closeModal).not.toHaveBeenCalled();
    expect(Reflect.get(findSwitch(mount, OVERCOAT), "disabled")).toBe(false);

    readSendButton(mount).click();
    await vi.waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1]?.headers["idempotency-key"]).not.toBe(requests[0]?.headers["idempotency-key"]);
  });

  it("says it may have reached the app when the server errors, locks the form, and sends again with the same key", async () => {
    const { mount, requests } = await startReady("failed");

    await sendRepair(mount, [OVERCOAT]);

    await vi.waitFor(() => expect(Reflect.get(readBanner(mount) ?? document.body, "heading")).toBe("The request didn’t finish"));
    expect(readBanner(mount)?.textContent).toContain("It may have reached the app");
    expect(Reflect.get(findSwitch(mount, OVERCOAT), "disabled")).toBe(true);
    expect(mount.querySelector("s-text-area")).toHaveProperty("disabled", true);
    expect(readSendButton(mount).textContent).toBe("Send again");

    await vi.waitFor(() => expect(readSendButton(mount)).toHaveProperty("disabled", false));
    readSendButton(mount).click();
    await vi.waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1]?.headers["idempotency-key"]).toBe(requests[0]?.headers["idempotency-key"]);
  });

  it("sends the original request again with the same key after a reload changed the order's quantities", async () => {
    // After the first load the order shrinks: the tote has 1 unit left, so the 2 chosen are no longer a valid quantity.
    let isOrderChanged = false;
    const wrapServer = (inner: GraphqlServer): GraphqlServer => (request) => {
      const answer = inner(request);
      if (!isOrderChanged || !answer || !("data" in answer)) return answer;
      return JSON.parse(JSON.stringify(answer).replace(/("name":"Canvas tote, natural","currentQuantity":)3/, "$11"));
    };
    const { mount, requests } = await startReady("failed", undefined, wrapServer);

    toggle(mount, TOTE);
    await vi.waitFor(() => expect(mount.querySelector("s-number-field")).not.toBeNull());
    typeQuantity(mount, "2");
    await sendRepair(mount, []);
    await vi.waitFor(() => expect(Reflect.get(readBanner(mount) ?? document.body, "heading")).toBe("The request didn’t finish"));

    isOrderChanged = true;
    const connectivity: { value: { internetConnected: string } } = Reflect.get(Reflect.get(window, "shopify"), "connectivity").current;
    connectivity.value = { internetConnected: "Disconnected" };
    await vi.waitFor(() => expect(mount.querySelector("s-empty-state")).not.toBeNull());
    connectivity.value = { internetConnected: "Connected" };
    // The old lines show for one render before the reload starts, so wait for the reloaded quantity.
    await vi.waitFor(() => expect(Reflect.get(findSwitch(mount, TOTE), "details")).toBe("Quantity 1"));

    await vi.waitFor(() => expect(readSendButton(mount)).toHaveProperty("disabled", false));
    readSendButton(mount).click();
    await vi.waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1]?.body).toEqual(requests[0]?.body);
    expect(requests[1]?.headers["idempotency-key"]).toBe(requests[0]?.headers["idempotency-key"]);
  });

  it("gives up on a request that gets no answer after 10 seconds, and sends the same key again", async () => {
    const { mount, requests } = await startReady("timed-out");
    vi.useFakeTimers({ shouldAdvanceTime: true });

    await sendRepair(mount, [OVERCOAT]);
    await vi.waitFor(() => expect(requests).toHaveLength(1));
    await vi.advanceTimersByTimeAsync(10_000);

    await vi.waitFor(() => expect(Reflect.get(readBanner(mount) ?? document.body, "heading")).toBe("The request didn’t finish"));
    expect(readBanner(mount)?.textContent).toContain("The answer took too long");
    expect(Reflect.get(findSwitch(mount, OVERCOAT), "disabled")).toBe(true);

    readSendButton(mount).click();
    await vi.waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1]?.headers["idempotency-key"]).toBe(requests[0]?.headers["idempotency-key"]);
  });

  it("ignores the answer to a send that gave up, and acts on the answer to the send that replaced it", async () => {
    // The first answer takes 12 seconds, so it lands after the send gave up at 10. The second, sent at 10, takes 3.
    const inner = createRepairBackend();
    let answerCount = 0;
    const backend = { url: inner.url, answer: (request: BackendRequest) => ({ ...inner.answer(request), delayMs: answerCount++ === 0 ? 12_000 : 3_000 }) };
    const { mount, hostEvents, requests } = await startReady("ready", backend);
    vi.useFakeTimers({ shouldAdvanceTime: true });

    await sendRepair(mount, [OVERCOAT]);
    await vi.waitFor(() => expect(requests).toHaveLength(1));
    await vi.advanceTimersByTimeAsync(10_000);
    await vi.waitFor(() => expect(readBanner(mount)).not.toBeNull());
    readSendButton(mount).click();
    await vi.waitFor(() => expect(requests).toHaveLength(2));

    await vi.advanceTimersByTimeAsync(2_500);
    expect(hostEvents.showToast).not.toHaveBeenCalled();
    expect(hostEvents.closeModal).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1_000);
    await vi.waitFor(() => expect(hostEvents.closeModal).toHaveBeenCalledTimes(1));
    expect(hostEvents.showToast).toHaveBeenCalledTimes(1);
  });

  it("shows the offline view and cannot send without a connection", async () => {
    const { mount } = await startModal("offline");

    expect(Reflect.get(mount.querySelector<HTMLElement>("s-empty-state") ?? document.body, "heading")).toBe("You’re offline");
    expect(readSendButton(mount)).toHaveProperty("disabled", true);
  });
});
