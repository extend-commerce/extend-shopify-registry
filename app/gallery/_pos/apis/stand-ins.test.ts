import { describe, expect, it, vi } from "vitest";

import { createCartStandIn } from "./cart-stand-in";
import { createShopifyStandIn } from "./create-shopify-stand-in";
import { createNavigationStandIn } from "./navigation-stand-in";
import { createSignalFactory } from "./signal";
import type { StandInHostEvents, StandInSettings } from "./stand-in-settings";
import { createStorageStandIn, PreviewStorageError, STORAGE_MAX_ENTRIES, STORAGE_MAX_VALUE_BYTES } from "./storage-stand-in";
import { createI18nStandIn } from "./translate-stand-in";

const LINE = { discounts: [], taxable: false, taxLines: [], properties: {}, isGiftCard: false };

function createSettings(overrides: Partial<StandInSettings> = {}): StandInSettings {
  return {
    device: "ipad",
    connectivity: "Connected",
    cart: {},
    catalogue: { "7": { title: "Canvas tote", price: 24, productId: 70 } },
    context: {},
    translations: { greeting: "Hello" },
    session: {},
    ...overrides,
  };
}

function createHostEvents(): StandInHostEvents {
  return { presentModal: vi.fn(), showToast: vi.fn(), closeModal: vi.fn() };
}

describe("the cart stand-in", () => {
  it("adds a line item from the catalogue and updates the signal and the totals", async () => {
    const cart = createCartStandIn(createSignalFactory(), {}, createSettings().catalogue);
    const seen: number[] = [];
    cart.current.subscribe((value) => seen.push(value.lineItems.length));
    await cart.addLineItem(7, 2);
    expect(seen).toEqual([0, 1]);
    expect(cart.current.value.subtotal).toBe("48.00");
    expect(cart.current.value.grandTotal).toBe("48.00");
  });

  it("rejects a variant that the scenario has not described", async () => {
    const cart = createCartStandIn(createSignalFactory(), {}, {});
    await expect(cart.addLineItem(99, 1)).rejects.toThrow("no variant 99");
  });

  it("adds a variant that only the scenario's lookup knows", async () => {
    const lookupVariant = (variantId: number) => (variantId === 99 ? { title: "Invented", price: 5, productId: 1 } : undefined);
    const cart = createCartStandIn(createSignalFactory(), {}, {}, {}, lookupVariant);
    await cart.addLineItem(99, 3);
    expect(cart.current.value.subtotal).toBe("15.00");
    await expect(cart.addLineItem(98, 1)).rejects.toThrow("no variant 98");
  });

  it("takes a percentage discount off the grand total", async () => {
    const cart = createCartStandIn(createSignalFactory(), { lineItems: [{ ...LINE, uuid: "a", price: 100, quantity: 1 }] }, {});
    await cart.applyCartDiscount("Percentage", "Loyalty", "10");
    expect(cart.current.value.cartDiscounts).toMatchObject([{ amount: 10, discountDescription: "Loyalty", type: "Percentage" }]);
    expect(cart.current.value.grandTotal).toBe("90.00");
  });

  it("waits before a cart call answers when the settings ask for a delay", async () => {
    vi.useFakeTimers();
    try {
      const cart = createCartStandIn(createSignalFactory(), { lineItems: [{ ...LINE, uuid: "a", price: 100, quantity: 1 }] }, {}, { delayMs: 4000 });
      let isDone = false;
      const applying = cart.applyCartDiscount("Percentage", "Loyalty", "10").then(() => {
        isDone = true;
      });

      await vi.advanceTimersByTimeAsync(3999);
      expect(isDone).toBe(false);
      expect(cart.current.value.cartDiscounts).toEqual([]);
      await vi.advanceTimersByTimeAsync(1);
      await applying;
      expect(cart.current.value.cartDiscounts).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("rejects a cart call with the settings' message and leaves the cart as it was", async () => {
    const cart = createCartStandIn(createSignalFactory(), { lineItems: [{ ...LINE, uuid: "a", price: 100, quantity: 1 }] }, {}, { failureMessage: "The cart is locked" });

    await expect(cart.applyCartDiscount("Percentage", "Loyalty", "10")).rejects.toThrow("The cart is locked");
    expect(cart.current.value.cartDiscounts).toEqual([]);
  });

  it("sets the customer and clears the cart", async () => {
    const cart = createCartStandIn(createSignalFactory(), { lineItems: [{ ...LINE, uuid: "a", price: 5, quantity: 1 }] }, {});
    await cart.setCustomer({ id: 3 });
    expect(cart.current.value.customer).toEqual({ id: 3 });
    await cart.clearCart();
    expect(cart.current.value).toMatchObject({ lineItems: [], subtotal: "0.00" });
    expect(cart.current.value.customer).toBeUndefined();
  });

  it("discounts one line and keeps the amount it was given", async () => {
    const cart = createCartStandIn(createSignalFactory(), { lineItems: [{ ...LINE, uuid: "a", price: 48, quantity: 2 }] }, {});

    await cart.setLineItemDiscount("a", "FixedAmount", "Staff", "5.00");

    expect(cart.current.value.lineItems[0]?.discounts).toEqual([{ amount: 5, discountDescription: "Staff", type: "FixedAmount" }]);
  });

  it("removes the discount from one line and leaves the others", async () => {
    const discounts = [{ amount: 10, type: "Percentage", discountDescription: "Loyalty" }];
    const cart = createCartStandIn(createSignalFactory(), { lineItems: [{ ...LINE, uuid: "a", quantity: 1, discounts }, { ...LINE, uuid: "b", quantity: 1, discounts }] }, {});

    await cart.removeLineItemDiscount("a");

    expect(cart.current.value.lineItems.map((lineItem) => lineItem.discounts.length)).toEqual([0, 1]);
  });

  it("adds properties to one line and leaves the others", async () => {
    const cart = createCartStandIn(createSignalFactory(), { lineItems: [{ ...LINE, uuid: "a", quantity: 1, properties: { size: "large" } }, { ...LINE, uuid: "b", quantity: 1 }] }, {});

    await cart.addLineItemProperties("a", { discount_reason: "staff" });

    expect(cart.current.value.lineItems[0]?.properties).toEqual({ size: "large", discount_reason: "staff" });
    expect(cart.current.value.lineItems[1]?.properties).toEqual({});
  });

  it("can fail the reason after the discount has changed the cart", async () => {
    const cart = createCartStandIn(createSignalFactory(), { lineItems: [{ ...LINE, uuid: "a", price: 48, quantity: 1 }] }, {}, { methodFailures: { addLineItemProperties: "The line properties didn’t save" } });

    await cart.setLineItemDiscount("a", "Percentage", "Staff", "10");
    await expect(cart.addLineItemProperties("a", { discount_reason: "staff" })).rejects.toThrow("didn’t save");

    expect(cart.current.value.lineItems[0]?.discounts).toHaveLength(1);
    expect(cart.current.value.lineItems[0]?.properties).toEqual({});
  });

  it("throws an error that names a method it does not support", () => {
    const cart = createCartStandIn(createSignalFactory(), {}, {});
    expect(() => cart.removeLineItem("a")).toThrow("shopify.cart.removeLineItem is not drawn by the Polish preview");
  });
});

describe("the storage stand-in", () => {
  it("stores, reads, lists and deletes values", async () => {
    const storage = createStorageStandIn(createSignalFactory());
    await storage.set("tier", { name: "Silver" });
    expect(await storage.get("tier")).toEqual({ name: "Silver" });
    expect(await storage.entries()).toEqual([["tier", { name: "Silver" }]]);
    expect(await storage.delete("tier")).toBe(true);
    expect(await storage.delete("tier")).toBe(false);
    expect(await storage.get("tier")).toBeUndefined();
  });

  it("notifies the signal of a key", async () => {
    const storage = createStorageStandIn(createSignalFactory());
    const seen: unknown[] = [];
    storage.current.draft.subscribe((value) => seen.push(value));
    await storage.set("draft", "a");
    await storage.clear();
    expect(seen).toEqual([undefined, "a", undefined]);
  });

  it.each([
    ["KeyType", () => createStorageStandIn(createSignalFactory()).set(42, "x")],
    ["KeySize", () => createStorageStandIn(createSignalFactory()).set("k".repeat(1025), "x")],
    ["RecordSize", () => createStorageStandIn(createSignalFactory()).set("big", "v".repeat(STORAGE_MAX_VALUE_BYTES + 1))],
  ])("rejects with a StorageError whose code is %s", async (code, attempt) => {
    const error = await attempt().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(PreviewStorageError);
    expect(error).toMatchObject({ name: "StorageError", code });
  });

  it("rejects the 101st entry with RecordsCount and still allows overwriting one", async () => {
    const storage = createStorageStandIn(createSignalFactory());
    for (let index = 0; index < STORAGE_MAX_ENTRIES; index += 1) await storage.set(`key-${index}`, index);
    await expect(storage.set("one-too-many", 1)).rejects.toMatchObject({ code: "RecordsCount" });
    await expect(storage.set("key-0", "again")).resolves.toBeUndefined();
  });
});

describe("the navigation stand-in", () => {
  it("starts on an entry with no url and moves on navigate and back", async () => {
    const navigation = createNavigationStandIn();
    expect(navigation.currentEntry.url).toBeNull();
    await navigation.navigate("ScreenTwo", { state: { id: 1 } });
    expect(navigation.currentEntry.url).toBe("ScreenTwo");
    expect(navigation.currentEntry.getState()).toEqual({ id: 1 });
    navigation.back();
    expect(navigation.currentEntry.url).toBeNull();
  });

  it("keeps the first entry when back is called on it", () => {
    const navigation = createNavigationStandIn();
    navigation.back();
    expect(navigation.currentEntry.url).toBeNull();
  });

  it("fires currententrychange with the entry it left, then navigatesuccess", async () => {
    const navigation = createNavigationStandIn();
    const events: string[] = [];
    navigation.addEventListener("currententrychange", (event) => events.push(`change from ${event.from.url}`));
    navigation.addEventListener("navigatesuccess", () => events.push("success"));
    await navigation.navigate("ScreenTwo");
    expect(events).toEqual(["change from null", "success"]);
  });

  it("stops calling a listener that was removed", async () => {
    const navigation = createNavigationStandIn();
    const listener = vi.fn();
    navigation.addEventListener("navigatesuccess", listener);
    navigation.removeEventListener("navigatesuccess", listener);
    await navigation.navigate("ScreenTwo");
    expect(listener).not.toHaveBeenCalled();
  });

  it("rejects a native POS screen, which it does not draw", async () => {
    await expect(createNavigationStandIn().navigate("shopify:point-of-sale/customers/1")).rejects.toThrow("native POS screen");
  });
});

describe("the i18n stand-in", () => {
  const i18n = createI18nStandIn({
    plain: "Hello",
    named: "Loaded {{name}}",
    items: { zero: "No items", one: "{{count}} item", other: "{{count}} items" },
  });

  it("returns a plain string and fills variables", () => {
    expect(i18n.translate("plain")).toBe("Hello");
    expect(i18n.translate("named", { name: "Alex" })).toBe("Loaded Alex");
  });

  it("picks the plural form from count, with zero as its own form", () => {
    expect([0, 1, 5].map((count) => i18n.translate("items", { count }))).toEqual(["No items", "1 item", "5 items"]);
  });

  it("throws for a missing key, a missing variable and a plural without count", () => {
    expect(() => i18n.translate("nope")).toThrow('no translation for "nope"');
    expect(() => i18n.translate("named")).toThrow("{{name}}");
    expect(() => i18n.translate("items")).toThrow("numeric count");
  });

  it("formats numbers and currency in en-US", () => {
    expect(i18n.formatNumber(1280)).toBe("1,280");
    expect(i18n.formatCurrency(10, { currency: "CAD" })).toContain("10.00");
  });
});

describe("the shopify stand-in", () => {
  it("asks the host to open the modal and show a toast", () => {
    const events = createHostEvents();
    const { shopify } = createShopifyStandIn(createSettings(), events);
    shopify.action.presentModal();
    shopify.toast.show("Saved");
    expect(events.presentModal).toHaveBeenCalledTimes(1);
    expect(events.showToast).toHaveBeenCalledWith("Saved");
  });

  it("answers isTablet from the device setting", async () => {
    const ipad = createShopifyStandIn(createSettings({ device: "ipad" }), createHostEvents());
    const iphone = createShopifyStandIn(createSettings({ device: "iphone" }), createHostEvents());
    expect(await ipad.shopify.device.isTablet()).toBe(true);
    expect(await iphone.shopify.device.isTablet()).toBe(false);
  });

  it("gives a fixed session token and a session that the scenario can adjust", async () => {
    const { shopify } = createShopifyStandIn(createSettings({ session: { currency: "CAD" } }), createHostEvents());
    const session = shopify.session;
    expect(await session.getSessionToken()).toBe("preview-session-token");
    expect(session.currentSession.currency).toBe("CAD");
  });

  it("reports the connectivity of the state", () => {
    const { shopify } = createShopifyStandIn(createSettings({ connectivity: "Disconnected" }), createHostEvents());
    expect(shopify.connectivity.current.value).toEqual({ internetConnected: "Disconnected" });
  });

  it("follows the running target in extension.target and allows the scanner on a modal target only", () => {
    const standIn = createShopifyStandIn(createSettings(), createHostEvents());
    standIn.setTarget("pos.home.tile.render");
    expect(standIn.shopify.extension.target).toBe("pos.home.tile.render");
    expect(() => standIn.shopify.scanner).toThrow("only available on a modal target");
    standIn.setTarget("pos.home.modal.render");
    expect(standIn.shopify.scanner.scannerData.current.value).toEqual({});
  });

  it("gives ids from the scenario's context and throws, naming the API, when the scenario has none", () => {
    const withCustomer = createShopifyStandIn(createSettings({ context: { customer: { id: 5 } } }), createHostEvents());
    expect(withCustomer.shopify.customer).toEqual({ id: 5 });
    expect(() => withCustomer.shopify.order).toThrow("shopify.order");
  });

  it("throws an error that names an API it does not have", () => {
    const { shopify } = createShopifyStandIn(createSettings(), createHostEvents());
    expect(() => Reflect.get(shopify, "camera")).toThrow("shopify.camera is not drawn by the Polish preview");
  });

  it("keeps the cart across targets", async () => {
    const standIn = createShopifyStandIn(createSettings(), createHostEvents());
    standIn.setTarget("pos.home.tile.render");
    await standIn.shopify.cart.addLineItem(7, 1);
    standIn.setTarget("pos.home.modal.render");
    expect(standIn.shopify.cart.current.value.lineItems).toHaveLength(1);
  });
});
