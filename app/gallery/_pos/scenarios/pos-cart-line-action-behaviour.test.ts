// @vitest-environment jsdom
import type { Cart, LineItem } from "@shopify/ui-extensions/point-of-sale";
import { afterEach, beforeAll, describe, expect, inject, it, vi } from "vitest";

import type { CartCallSettings, StandInHostEvents } from "../apis/stand-in-settings";
import { definePosElements } from "../elements/define-pos-elements";
import { createPreviewSession, type PreviewSession } from "../runtime/preview-session";
import { createDiscountLine, POS_CART_LINE_ACTION_SCENARIO } from "./pos-cart-line-action-scenario";
import { resolveScenarioRun } from "./pos-scenario";

const entryBaseUrl = new URL("../pos-cart-line-action/", inject("posFixtureBundleUrl")).href;
const [, MODAL_TARGET] = POS_CART_LINE_ACTION_SCENARIO.targets;
let session: PreviewSession | undefined;
let latestCart: Cart | undefined;

beforeAll(() => definePosElements());

afterEach(() => {
  session?.dispose();
  session = undefined;
  latestCart = undefined;
  document.body.replaceChildren();
});

async function startModal(line: LineItem, currency: string, cartCalls?: CartCallSettings): Promise<{ mount: HTMLElement; hostEvents: StandInHostEvents }> {
  const resolved = resolveScenarioRun(POS_CART_LINE_ACTION_SCENARIO, "ready", "ipad");
  const hostEvents: StandInHostEvents = { presentModal: vi.fn(), showToast: vi.fn(), closeModal: vi.fn() };
  session = createPreviewSession({
    scope: window,
    run: {
      ...resolved,
      standIn: { ...resolved.standIn, cartCalls, cart: { currency, lineItems: [line] }, context: { cartLineItem: line } },
    },
    hostEvents,
    entryBaseUrl,
    loadModule: (url) => import(/* @vite-ignore */ url),
    onRunError: (error) => {
      throw error;
    },
  });
  session.watchCart((cart) => {
    latestCart = cart;
  });
  const mount = document.createElement("div");
  document.body.append(mount);
  await session.runTarget(MODAL_TARGET, mount);
  return { mount, hostEvents };
}

function readApplyButton(mount: ParentNode): HTMLElement {
  const button = mount.querySelector<HTMLElement>("s-button[slot=secondary-actions]");
  if (!button) throw new Error("No Apply button");
  return button;
}

function readField(mount: ParentNode): HTMLElement {
  const field = mount.querySelector<HTMLElement>("s-number-field");
  if (!field) throw new Error("No amount field");
  return field;
}

function typeAmount(mount: ParentNode, text: string): void {
  const control = readField(mount).shadowRoot?.querySelector<HTMLInputElement>(".control");
  if (!control) throw new Error("No amount control");
  control.value = text;
  control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
}

function choose(mount: ParentNode, label: string): void {
  const choice = [...mount.querySelectorAll<HTMLElement>("s-choice")].find((candidate) => candidate.textContent?.trim() === label);
  if (!choice) throw new Error(`No choice says ${label}`);
  choice.click();
}

async function applyDiscount(mount: ParentNode, amount: string, reason = "Staff"): Promise<void> {
  typeAmount(mount, amount);
  choose(mount, reason);
  await vi.waitFor(() => expect(readApplyButton(mount)).toHaveProperty("disabled", false));
  readApplyButton(mount).click();
}

function readCartSignal(): object {
  const root = Reflect.get(window, "shopify");
  if (typeof root !== "object" || root === null || !("cart" in root)) throw new Error("No cart");
  const cartApi = Reflect.get(root, "cart");
  if (typeof cartApi !== "object" || cartApi === null || !("current" in cartApi)) throw new Error("No cart signal");
  const signal = Reflect.get(cartApi, "current");
  if (typeof signal !== "object" || signal === null || !("value" in signal)) throw new Error("No cart value");
  return signal;
}

function lineProperties(): Record<string, string> {
  return latestCart?.lineItems[0]?.properties ?? {};
}

describe("discounting the open cart line", () => {
  it("shows the price before and after, then writes the discount and the reason and closes", async () => {
    const { mount, hostEvents } = await startModal(createDiscountLine("Blue sweater, large", 10.01, { quantity: 3 }), "USD");

    expect(mount.textContent).toContain("$10.01 each, $30.03 for 3");
    typeAmount(mount, "33");
    await vi.waitFor(() => expect(mount.textContent).toContain("$6.71 each after the discount, $20.13 for 3"));

    await applyDiscount(mount, "33");

    await vi.waitFor(() => expect(hostEvents.closeModal).toHaveBeenCalled());
    expect(hostEvents.showToast).toHaveBeenCalledWith("33% discount applied to Blue sweater, large");
    expect(latestCart?.lineItems[0]?.discounts).toMatchObject([{ type: "Percentage", amount: 33, discountDescription: "Staff" }]);
    expect(lineProperties()).toEqual({ discount_reason: "staff" });
  });

  it("prices yen with no decimals and dinars with three, and the line total matches the unit", async () => {
    const { mount: yen } = await startModal(createDiscountLine("Blue sweater, large", 1000, { quantity: 3 }), "JPY");
    typeAmount(yen, "10");
    await vi.waitFor(() => expect(yen.textContent).toContain("¥900 each after the discount, ¥2,700 for 3"));

    document.body.replaceChildren();
    session?.dispose();
    const { mount: dinar } = await startModal(createDiscountLine("Blue sweater, large", 1.234, { quantity: 2 }), "KWD");
    choose(dinar, "Amount per unit");
    typeAmount(dinar, "0.1");
    await vi.waitFor(() => expect(dinar.textContent).toContain("KWD\u00a01.134 each after the discount, KWD\u00a02.268 for 2"));
  });

  it("keeps Apply off and names the problem when the value is not a discount", async () => {
    const { mount } = await startModal(createDiscountLine("Blue sweater, large", 48), "USD");

    typeAmount(mount, "0");
    await vi.waitFor(() => expect(Reflect.get(readField(mount), "error")).toBe("Enter a number above 0"));
    expect(readApplyButton(mount)).toHaveProperty("disabled", true);

    typeAmount(mount, "101");
    await vi.waitFor(() => expect(Reflect.get(readField(mount), "error")).toBe("Enter at most 100 percent"));

    choose(mount, "Amount per unit");
    typeAmount(mount, "48.01");
    await vi.waitFor(() => expect(Reflect.get(readField(mount), "error")).toBe("Enter at most $48.00, the price of one"));
    expect(latestCart?.lineItems[0]?.discounts).toEqual([]);
  });

  it("says a gift card, a line with no price, and a locked cart cannot be discounted", async () => {
    const { mount: gift } = await startModal(createDiscountLine("Gift card", 25, { isGiftCard: true }), "USD");
    expect(gift.textContent).toContain("Gift cards can’t be discounted");
    expect(gift.querySelector("s-number-field")).toBeNull();
    expect(readApplyButton(gift)).toHaveProperty("disabled", true);

    document.body.replaceChildren();
    session?.dispose();
    const { mount: noPrice } = await startModal(createDiscountLine("Custom sale", undefined), "USD");
    expect(noPrice.textContent).toContain("This item has no price, so it can’t be discounted");

    document.body.replaceChildren();
    session?.dispose();
    const { mount: locked } = await startModal(createDiscountLine("Blue sweater, large", 48), "USD");
    const signal = readCartSignal();
    const value = Reflect.get(signal, "value");
    Reflect.set(signal, "value", { ...value, editable: false });
    await vi.waitFor(() => expect(locked.textContent).toContain("This cart can’t be changed, so this item can’t be discounted"));
  });

  it("leaves the modal open when the discount lands and the reason does not", async () => {
    const { mount, hostEvents } = await startModal(createDiscountLine("Blue sweater, large", 48), "USD", { methodFailures: { addLineItemProperties: "The line properties didn’t save" } });

    await applyDiscount(mount, "10");

    await vi.waitFor(() => expect(mount.querySelector("s-banner")).not.toBeNull());
    expect(Reflect.get(mount.querySelector("s-banner") as Element, "heading")).toBe("Discount applied, reason didn’t save");
    expect(hostEvents.closeModal).not.toHaveBeenCalled();
    expect(latestCart?.lineItems[0]?.discounts).toMatchObject([{ type: "Percentage", amount: 10 }]);
    expect(lineProperties()).toEqual({});
  });

  it("takes an existing discount off before the new one goes on, so the two never add up", async () => {
    const discounted = createDiscountLine("Blue sweater, large", 48, { discounts: [{ amount: 10, type: "Percentage", discountDescription: "Loyalty" }] });
    const { mount, hostEvents } = await startModal(discounted, "USD");

    expect(mount.textContent).toContain("This item already has 10% off, Loyalty");
    await applyDiscount(mount, "20", "Damaged");

    await vi.waitFor(() => expect(hostEvents.closeModal).toHaveBeenCalled());
    expect(latestCart?.lineItems[0]?.discounts).toMatchObject([{ type: "Percentage", amount: 20, discountDescription: "Damaged" }]);
  });

  it("keeps the old discount and says the earlier one may be gone when taking it off fails", async () => {
    const discounted = createDiscountLine("Blue sweater, large", 48, { discounts: [{ amount: 10, type: "Percentage", discountDescription: "Loyalty" }] });
    const { mount, hostEvents } = await startModal(discounted, "USD", { methodFailures: { removeLineItemDiscount: "The cart is busy" } });

    await applyDiscount(mount, "20");

    await vi.waitFor(() => expect(mount.querySelector("s-banner")).not.toBeNull());
    expect(mount.querySelector("s-banner")?.textContent).toContain("The earlier discount may be gone. Details: The cart is busy");
    expect(hostEvents.closeModal).not.toHaveBeenCalled();
    expect(latestCart?.lineItems[0]?.discounts).toMatchObject([{ amount: 10 }]);
  });

  it("says the item is no longer in the cart when staff remove it while the modal is open", async () => {
    const { mount } = await startModal(createDiscountLine("Blue sweater, large", 48), "USD");
    const signal = readCartSignal();
    Reflect.set(signal, "value", { ...Reflect.get(signal, "value"), lineItems: [] });

    await vi.waitFor(() => expect(mount.textContent).toContain("This item is no longer in the cart"));
    expect(readApplyButton(mount)).toHaveProperty("disabled", true);
  });
});
