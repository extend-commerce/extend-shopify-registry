import { afterEach, describe, expect, it, vi } from "vitest";

import type { CheckoutShopify, ThankYouShopify } from "./checkout-stand-in";
import { createExtensionFetchStandIn } from "./extension-fetch-stand-in";
import { createExtensionStandIn } from "./create-extension-stand-in";
import type { ExtensionHostEvents, ExtensionStandInSettings } from "./extension-stand-in-settings";
import { readSummary } from "./summary-source";
import { ALL_INSTRUCTIONS_ALLOWED, createStandInSettings } from "@/app/gallery/_extensions/scenarios/sample-stand-in-settings";

const TOTE = "gid://shopify/ProductVariant/1001";
const BEESWAX = "gid://shopify/ProductVariant/1004";
const NO_HOST_EVENTS: ExtensionHostEvents = { showToast: () => () => {}, closeModal: () => {}, navigate: () => {} };

function createStandIn(settings: ExtensionStandInSettings = createStandInSettings(), graphql: Record<string, { data: unknown }> = {}) {
  const fetchStandIn = createExtensionFetchStandIn({ graphql, appServer: {}, capabilities: settings.capabilities });
  const standIn = createExtensionStandIn(settings, NO_HOST_EVENTS, fetchStandIn);
  standIn.setTarget(settings.kind === "thank-you" ? "purchase.thank-you.block.render" : "purchase.checkout.block.render");
  return standIn;
}

// The stand-in's own type is `object` so the session can install any of them. A test reads it as the checkout `shopify`.
function readCheckout(settings?: ExtensionStandInSettings): { shopify: CheckoutShopify; summary: ReturnType<typeof createStandIn>["summary"] } {
  const standIn = createStandIn(settings);
  return { shopify: standIn.shopify as CheckoutShopify, summary: standIn.summary };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("the checkout reads", () => {
  it("gives the cart's lines, cost, note and instructions as signals", () => {
    const { shopify } = readCheckout(createStandInSettings({ note: "Leave with the neighbour" }));
    expect(shopify.lines.value.map((line) => line.merchandise.title)).toEqual(["Canvas tote", "Enamel camp mug", "Linen napkins, set of four"]);
    expect(shopify.cost.subtotalAmount.value).toEqual({ amount: 116, currencyCode: "USD" });
    expect(shopify.cost.totalAmount.value.amount).toBe(130.75);
    expect(shopify.note.value).toBe("Leave with the neighbour");
    expect(shopify.instructions.value).toEqual(ALL_INSTRUCTIONS_ALLOWED);
  });

  it("tells a subscriber the current value at once, like a preact signal", () => {
    const { shopify } = readCheckout();
    const listener = vi.fn();
    shopify.note.subscribe(listener);
    expect(listener).toHaveBeenCalledWith(undefined);
  });

  it("gives the capabilities, the merchant's settings and the localization", () => {
    const { shopify } = readCheckout(createStandInSettings({ capabilities: ["api_access", "network_access"], settings: { heading: "Free shipping over $75" } }));
    expect(shopify.extension.capabilities.value).toEqual(["api_access", "network_access"]);
    expect(shopify.extension.target).toBe("purchase.checkout.block.render");
    expect(shopify.settings.value.heading).toBe("Free shipping over $75");
    expect(shopify.localization.country.value).toEqual({ isoCode: "US" });
    expect(shopify.localization.currency.value).toEqual({ isoCode: "USD" });
  });

  it("translates from the locale file and formats money", () => {
    const { shopify } = readCheckout();
    expect(shopify.i18n.translate("itemCount", { count: 2 })).toBe("2 items");
    expect(shopify.i18n.formatCurrency(48)).toBe("$48.00");
    expect(() => shopify.i18n.translate("missing")).toThrow('no translation for "missing"');
  });

  it("stores values as JSON, reads null for a key it does not have, and deletes", async () => {
    const { shopify } = readCheckout();
    expect(await shopify.storage.read("dismissed")).toBeNull();
    await shopify.storage.write("dismissed", { at: 5 });
    expect(await shopify.storage.read("dismissed")).toEqual({ at: 5 });
    await shopify.storage.delete("dismissed");
    expect(await shopify.storage.read("dismissed")).toBeNull();
  });

  it("starts with the stored values a scenario asks for, so a state can open as if the buyer had been here before", async () => {
    const { shopify } = readCheckout(createStandInSettings({ storedValues: { "survey-answered-5001": true, "last-seen": { at: 5 } } }));

    expect(await shopify.storage.read("survey-answered-5001")).toBe(true);
    expect(await shopify.storage.read("last-seen")).toEqual({ at: 5 });
    expect(await shopify.storage.read("other")).toBeNull();
  });

  it("gives a fixed session token", async () => {
    expect(await readCheckout().shopify.sessionToken.get()).toBe("preview-session-token");
  });

  it("leaves the buyer identity and shipping address out until the scenario has them, as a store without protected customer data does", () => {
    const bare = readCheckout().shopify;
    expect(bare.buyerIdentity).toBeUndefined();
    expect(bare.shippingAddress?.value).toBeUndefined();
    const known = readCheckout(createStandInSettings({ buyerIdentity: { email: "sam@example.com" }, shippingAddress: { city: "Leeds", countryCode: "GB" } })).shopify;
    expect(known.buyerIdentity?.email.value).toBe("sam@example.com");
    expect(known.shippingAddress?.value?.city).toBe("Leeds");
  });

  it("names a member nobody drew when the extension reads it", () => {
    expect(() => Reflect.get(readCheckout().shopify, "analytics")).toThrow("shopify.analytics is not drawn by the Polish preview");
    expect(() => Reflect.get(readCheckout().shopify, "orderConfirmation")).toThrow("only on thank-you targets");
  });
});

describe("a cart change", () => {
  it("adds a line and updates lines, cost and the host's summary together", async () => {
    const { shopify, summary } = readCheckout();
    const answer = await shopify.applyCartLinesChange({ type: "addCartLine", merchandiseId: BEESWAX, quantity: 1 });
    expect(answer).toEqual({ type: "success" });
    expect(shopify.lines.value).toHaveLength(4);
    expect(shopify.cost.subtotalAmount.value.amount).toBe(130);
    expect(readSummary(summary).lines.at(-1)).toMatchObject({ title: "Beeswax wrap, large", quantity: 1 });
  });

  it("resolves with type error for a variant it does not know, and changes nothing", async () => {
    const { shopify } = readCheckout();
    const answer = await shopify.applyCartLinesChange({ type: "addCartLine", merchandiseId: "gid://shopify/ProductVariant/9", quantity: 1 });
    expect(answer.type).toBe("error");
    expect(shopify.lines.value).toHaveLength(3);
  });

  it("resolves with type error, and changes nothing, when the scenario makes a kind of write fail", async () => {
    const { shopify } = readCheckout(createStandInSettings({ changes: { cartLines: { failureMessage: "Inventory check failed" } } }));
    expect(await shopify.applyCartLinesChange({ type: "addCartLine", merchandiseId: TOTE, quantity: 1 })).toEqual({ type: "error", message: "Inventory check failed" });
    expect(shopify.lines.value[0]?.quantity).toBe(1);
    expect(await shopify.applyNoteChange({ type: "updateNote", note: "Hi" })).toEqual({ type: "success" });
  });

  it("is refused by an instruction that says no, at once, and says which instruction", async () => {
    const instructions = { ...ALL_INSTRUCTIONS_ALLOWED, lines: { canAddCartLine: false, canRemoveCartLine: true, canUpdateCartLine: true } };
    const { shopify } = readCheckout(createStandInSettings({ instructions }));
    const answer = await shopify.applyCartLinesChange({ type: "addCartLine", merchandiseId: TOTE, quantity: 1 });
    expect(answer).toEqual({ type: "error", message: expect.stringContaining("lines.canAddCartLine is false") });
    expect(shopify.lines.value[0]?.quantity).toBe(1);
    expect((await shopify.applyCartLinesChange({ type: "removeCartLine", id: "gid://shopify/CartLine/1", quantity: 1 })).type).toBe("success");
  });

  it("succeeds late: the answer and the change both wait for the delay", async () => {
    vi.useFakeTimers();
    const { shopify } = readCheckout(createStandInSettings({ changes: { note: { delayMs: 11_000 } } }));
    const pending = shopify.applyNoteChange({ type: "updateNote", note: "Ring twice" });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(shopify.note.value).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await pending).toEqual({ type: "success" });
    expect(shopify.note.value).toBe("Ring twice");
  });

  it("lets a later write finish first, so an older answer can land after a newer one", async () => {
    vi.useFakeTimers();
    const { shopify } = readCheckout(createStandInSettings({ changes: { note: { delayMs: 3_000 } } }));
    const slow = shopify.applyNoteChange({ type: "updateNote", note: "first" });
    await vi.advanceTimersByTimeAsync(1_000);
    shopify.applyNoteChange({ type: "removeNote" });
    await vi.advanceTimersByTimeAsync(3_000);
    await slow;
    expect(shopify.note.value).toBeUndefined();
  });
});

describe("the other writes", () => {
  it("sets and removes the note", async () => {
    const { shopify } = readCheckout();
    await shopify.applyNoteChange({ type: "updateNote", note: "Gate code 4471" });
    expect(shopify.note.value).toBe("Gate code 4471");
    await shopify.applyNoteChange({ type: "removeNote" });
    expect(shopify.note.value).toBeUndefined();
  });

  it("refuses a note when instructions say the note cannot change", async () => {
    const { shopify } = readCheckout(createStandInSettings({ instructions: { ...ALL_INSTRUCTIONS_ALLOWED, notes: { canUpdateNote: false } } }));
    expect((await shopify.applyNoteChange({ type: "updateNote", note: "x" })).type).toBe("error");
    expect(shopify.note.value).toBeUndefined();
  });

  it("updates and removes an attribute without touching the others", async () => {
    const { shopify } = readCheckout(createStandInSettings({ attributes: [{ key: "source", value: "email" }] }));
    await shopify.applyAttributeChange({ type: "updateAttribute", key: "gift", value: "yes" });
    expect(shopify.attributes.value).toEqual([{ key: "source", value: "email" }, { key: "gift", value: "yes" }]);
    await shopify.applyAttributeChange({ type: "removeAttribute", key: "source" });
    expect(shopify.attributes.value).toEqual([{ key: "gift", value: "yes" }]);
  });

  it("writes a cart metafield into appMetafields, replacing the same key, and deletes it", async () => {
    const { shopify } = readCheckout();
    await shopify.applyMetafieldChange({ type: "updateCartMetafield", metafield: { namespace: "custom", key: "delivery_window", value: "morning", type: "single_line_text_field" } });
    await shopify.applyMetafieldChange({ type: "updateCartMetafield", metafield: { namespace: "custom", key: "delivery_window", value: "evening", type: "single_line_text_field" } });
    expect(shopify.appMetafields.value).toHaveLength(1);
    expect(shopify.appMetafields.value[0]).toMatchObject({ target: { type: "cart" }, metafield: { key: "delivery_window", value: "evening" } });
    await shopify.applyMetafieldChange({ type: "removeCartMetafield", namespace: "custom", key: "delivery_window" });
    expect(shopify.appMetafields.value).toEqual([]);
  });

  it("is refused to delete a metafield when only setting is allowed", async () => {
    const metafields = { canSetCartMetafields: true, canDeleteCartMetafield: false };
    const { shopify } = readCheckout(createStandInSettings({ instructions: { ...ALL_INSTRUCTIONS_ALLOWED, metafields } }));
    expect((await shopify.applyMetafieldChange({ type: "updateCartMetafield", metafield: { key: "a", value: "b", type: "single_line_text_field" } })).type).toBe("success");
    expect(await shopify.applyMetafieldChange({ type: "removeCartMetafield", key: "a" })).toEqual({ type: "error", message: expect.stringContaining("canDeleteCartMetafield") });
  });

  it("applies a known discount code to the cost, rejects an unknown one, and removes it again", async () => {
    const { shopify } = readCheckout();
    expect(await shopify.applyDiscountCodeChange({ type: "addDiscountCode", code: "WELCOME10" })).toEqual({ type: "success" });
    expect(shopify.discountCodes.value).toEqual([{ code: "WELCOME10" }]);
    expect(shopify.discountAllocations.value).toEqual([{ type: "code", code: "WELCOME10", discountedAmount: { amount: 11.6, currencyCode: "USD" } }]);
    expect(shopify.cost.totalAmount.value.amount).toBe(119.15);
    expect((await shopify.applyDiscountCodeChange({ type: "addDiscountCode", code: "NOPE" })).type).toBe("error");
    await shopify.applyDiscountCodeChange({ type: "removeDiscountCode", code: "WELCOME10" });
    expect(shopify.cost.totalAmount.value.amount).toBe(130.75);
  });
});

describe("shopify.query", () => {
  const SETTINGS = createStandInSettings({ capabilities: ["api_access"] });

  it("answers a Storefront query from the scenario's fixture by operation name", async () => {
    const standIn = createStandIn(SETTINGS, { Offers: { data: { products: { nodes: [{ title: "Beeswax wrap" }] } } } });
    const answer = await (standIn.shopify as CheckoutShopify).query<{ products: { nodes: { title: string }[] } }>("query Offers { products(first: 1) { nodes { title } } }");
    expect(answer.data?.products.nodes[0]?.title).toBe("Beeswax wrap");
  });

  it("rejects without the api_access capability, as a store does", async () => {
    const standIn = createStandIn(createStandInSettings({ capabilities: [] }), { Offers: { data: {} } });
    await expect((standIn.shopify as CheckoutShopify).query("query Offers { shop { name } }")).rejects.toThrow("api_access");
  });

  it("gives graphql errors back with the shape the package types", async () => {
    const fetchStandIn = createExtensionFetchStandIn({ graphql: { Offers: { errors: [{ message: "Throttled" }] } }, appServer: {}, capabilities: ["api_access"] });
    const standIn = createExtensionStandIn(SETTINGS, NO_HOST_EVENTS, fetchStandIn);
    const answer = await (standIn.shopify as CheckoutShopify).query("query Offers { shop { name } }");
    expect(answer.errors?.[0]).toMatchObject({ message: "Throttled", extensions: { code: "PREVIEW_ERROR" } });
  });
});

describe("the thank-you page", () => {
  const THANK_YOU = createStandInSettings({ kind: "thank-you", orderConfirmation: { order: { id: "gid://shopify/Order/5001" }, number: "1042", isFirstOrder: true } });

  it("reads the cart and the order confirmation", () => {
    const shopify = createStandIn(THANK_YOU).shopify as ThankYouShopify;
    expect(shopify.orderConfirmation.value).toEqual({ order: { id: "gid://shopify/Order/5001" }, number: "1042", isFirstOrder: true });
    expect(shopify.lines.value).toHaveLength(3);
  });

  it("has no write methods, and the error says why", () => {
    const shopify = createStandIn(THANK_YOU).shopify;
    for (const method of ["applyNoteChange", "applyCartLinesChange", "applyMetafieldChange", "applyAttributeChange", "applyDiscountCodeChange"]) {
      expect(() => Reflect.get(shopify, method)).toThrow("not on a thank-you target");
    }
  });

  it("needs an order confirmation in the scenario", () => {
    expect(() => createStandIn(createStandInSettings({ kind: "thank-you" }))).toThrow("orderConfirmation");
  });
});
