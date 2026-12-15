import { describe, expect, it, vi } from "vitest";

import { createExtensionStandIn } from "./create-extension-stand-in";
import { createExtensionFetchStandIn } from "./extension-fetch-stand-in";
import type { ExtensionHostEvents, ExtensionStandInSettings } from "./extension-stand-in-settings";
import type { AccountShopify } from "./account-stand-in";
import { SAMPLE_LINES, createStandInSettings } from "@/app/gallery/_extensions/scenarios/sample-stand-in-settings";

function createSettings(overrides: Partial<ExtensionStandInSettings> = {}): ExtensionStandInSettings {
  return createStandInSettings({
    kind: "customer-account",
    capabilities: [],
    account: { order: { id: "gid://shopify/Order/5001", name: "#1042", processedAt: "2026-12-01T10:00:00Z" }, orderId: "gid://shopify/Order/5001", customerId: "gid://shopify/Customer/77" },
    ...overrides,
  });
}

function createStandIn(target: string, settings = createSettings(), events: Partial<ExtensionHostEvents> = {}) {
  const hostEvents: ExtensionHostEvents = { showToast: () => () => {}, closeModal: () => {}, navigate: () => {}, ...events };
  const standIn = createExtensionStandIn(settings, hostEvents, createExtensionFetchStandIn({ graphql: {}, appServer: {}, capabilities: settings.capabilities }));
  standIn.setTarget(target);
  // The stand-in's own type is `object` so the session can install any of them. A test reads it as the customer account `shopify`.
  return { ...standIn, shopify: standIn.shopify as AccountShopify };
}

describe("the order status targets", () => {
  const TARGET = "customer-account.order-status.block.render";

  it("give the order, its lines, cost and the full localization", () => {
    const { shopify } = createStandIn(TARGET);
    expect(shopify.order?.value).toMatchObject({ name: "#1042" });
    expect(shopify.lines?.value).toHaveLength(SAMPLE_LINES.length);
    expect(shopify.cost?.subtotalAmount.value.amount).toBe(116);
    expect(shopify.localization.language.value).toEqual({ isoCode: "en" });
    expect(Reflect.get(shopify.localization, "currency").value).toEqual({ isoCode: "USD" });
  });

  it("have no orderId and no close, and say which targets do", () => {
    const { shopify } = createStandIn(TARGET);
    expect(() => shopify.orderId).toThrow("the order action targets");
    expect(() => shopify.close).toThrow("customer-account.order.action.render");
  });
});

describe("the other targets", () => {
  it("throw for order members that the package types do not give the profile block", () => {
    const { shopify } = createStandIn("customer-account.profile.block.render");
    expect(() => shopify.order).toThrow("shopify.order is not on customer-account.profile.block.render");
    expect(() => shopify.lines).toThrow("order status targets");
    expect(Reflect.get(shopify, "localization")).not.toHaveProperty("currency");
  });

  it("give the order action targets their order id, and the modal alone gets close", () => {
    const closeModal = vi.fn();
    const menuItem = createStandIn("customer-account.order.action.menu-item.render", createSettings(), { closeModal });
    expect(menuItem.shopify.orderId).toBe("gid://shopify/Order/5001");
    expect(() => menuItem.shopify.close).toThrow("customer-account.order.action.render");
    const modal = createStandIn("customer-account.order.action.render", createSettings(), { closeModal });
    modal.shopify.close?.();
    expect(closeModal).toHaveBeenCalledOnce();
  });

  it("says the scenario lacks an order id instead of returning undefined", () => {
    const { shopify } = createStandIn("customer-account.order.action.render", createSettings({ account: {} }));
    expect(() => shopify.orderId).toThrow("orderId");
  });

  it("give the authenticated account, and follow the running target", () => {
    const { shopify, setTarget } = createStandIn("customer-account.page.render", createSettings({ account: { customerId: "gid://shopify/Customer/77", purchasingCompany: { companyId: "gid://shopify/Company/3" } } }));
    expect(shopify.authenticatedAccount.customer.value).toEqual({ id: "gid://shopify/Customer/77" });
    expect(shopify.authenticatedAccount.purchasingCompany.value).toEqual({ company: { id: "gid://shopify/Company/3" }, location: undefined });
    expect(shopify.extension.target).toBe("customer-account.page.render");
    setTarget("customer-account.profile.block.render");
    expect(shopify.extension.target).toBe("customer-account.profile.block.render");
  });

  it("shows a toast through the host and hides it again", async () => {
    const hide = vi.fn();
    const showToast = vi.fn(() => hide);
    const { shopify } = createStandIn("customer-account.page.render", createSettings(), { showToast });
    const toast = await shopify.toast.show("Saved");
    expect(showToast).toHaveBeenCalledWith("Saved");
    toast.hide();
    expect(hide).toHaveBeenCalled();
  });

  it("names a member nobody drew", () => {
    const { shopify } = createStandIn("customer-account.page.render");
    expect(() => Reflect.get(shopify, "intents")).toThrow("shopify.intents is not drawn by the Polish preview");
  });
});

describe("the global navigation", () => {
  it("records an entry, tells listeners and the host, and keeps the state of the entry", () => {
    const navigate = vi.fn();
    const { navigation } = createStandIn("customer-account.page.render", createSettings(), { navigate });
    const listener = vi.fn();
    navigation?.addEventListener("currententrychange", listener);
    navigation?.navigate("shopify:customer-account/orders", { state: { from: "wishlist" }, history: "auto" });
    expect(navigate).toHaveBeenCalledWith("shopify:customer-account/orders");
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ navigationType: "push" }));
    expect(navigation?.currentEntry.url).toBe("shopify:customer-account/orders");
    expect(navigation?.currentEntry.getState()).toEqual({ from: "wishlist" });
    navigation?.updateCurrentEntry({ state: { page: 2 } });
    expect(navigation?.currentEntry.getState()).toEqual({ page: 2 });
  });

  it("calls a replace a replace, and stops calling a listener that was removed", () => {
    const { navigation } = createStandIn("customer-account.page.render");
    const listener = vi.fn();
    navigation?.addEventListener("currententrychange", listener);
    navigation?.navigate("shopify:customer-account/profile", { history: "replace" });
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ navigationType: "replace" }));
    navigation?.removeEventListener("currententrychange", listener);
    navigation?.navigate("shopify:customer-account/orders");
    expect(listener).toHaveBeenCalledOnce();
  });

  it("exists only for customer accounts", () => {
    const standIn = createExtensionStandIn(createStandInSettings(), { showToast: () => () => {}, closeModal: () => {}, navigate: () => {} }, createExtensionFetchStandIn({ graphql: {}, appServer: {}, capabilities: [] }));
    expect(standIn.navigation).toBeUndefined();
  });
});
