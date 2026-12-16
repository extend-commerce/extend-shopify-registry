import type { LineItem } from "@shopify/ui-extensions/point-of-sale";

import translations from "@/registry/extend-shopify/pos/pos-cart-line-action/locales/en.default.json";

import type { PosScenario } from "./pos-scenario";

const LINE_BASE = { discounts: [], taxable: false, taxLines: [], properties: {}, isGiftCard: false, quantity: 2 };

export function createDiscountLine(title: string, price: number | undefined, overrides: Partial<LineItem> = {}): LineItem {
  return { ...LINE_BASE, uuid: "line-sweater", title, price, ...overrides };
}

const LONG_TITLE = "Hand-loomed merino travel wrap in midnight indigo with a contrast whipstitch, extra long";
const LONG_VARIANT = "size extra-extra-large, washed black, gift box with a handwritten card";
const SWEATER = createDiscountLine("Blue sweater, large", 48);
const DISCOUNTED = createDiscountLine("Blue sweater, large", 48, { discounts: [{ amount: 10, type: "Percentage", discountDescription: "Loyalty" }] });
const GIFT_CARD = createDiscountLine("Gift card", 25, { isGiftCard: true });
const WORST_LINE = createDiscountLine(`${LONG_TITLE}, ${LONG_VARIANT}`, 8999.99, { quantity: 1 });
const HOLD_MS = 60_000;

const LONG_TRANSLATIONS = {
  ...translations,
  menu_item_label: "Discount this one item after checking the price and the reason for the change",
  modal_heading: "Discount this one item after checking the price",
  apply_button: "Apply the discount to this one item",
  reason_heading: "Reason for discounting this one item",
};

export const POS_CART_LINE_ACTION_SCENARIO: PosScenario = {
  name: "pos-cart-line-action",
  targets: [
    { target: "pos.cart.line-item-details.action.menu-item.render", module: "MenuItem" },
    { target: "pos.cart.line-item-details.action.render", module: "ActionModal" },
  ],
  base: {
    connectivity: "Connected",
    cart: { currency: "USD", lineItems: [SWEATER] },
    catalogue: {},
    context: { cartLineItem: SWEATER },
    translations,
    session: { currency: "USD" },
  },
  graphql: {},
  states: [
    { key: "menu-item", label: "Menu item", overrides: {} },
    { key: "ready", label: "Ready", overrides: { isModalOpen: true } },
    {
      key: "existing-discount",
      label: "Existing discount",
      overrides: { isModalOpen: true, cart: { currency: "USD", lineItems: [DISCOUNTED] }, context: { cartLineItem: DISCOUNTED } },
    },
    { key: "invalid", label: "Invalid (enter 0)", overrides: { isModalOpen: true } },
    { key: "applying", label: "Applying (enter 10, choose Staff, tap Apply)", overrides: { isModalOpen: true, cartCalls: { delayMs: 4000 } } },
    { key: "applied", label: "Applied (enter 10, choose Staff, tap Apply)", overrides: { isModalOpen: true } },
    { key: "failed", label: "Discount fails (enter 10, choose Staff, tap Apply)", overrides: { isModalOpen: true, cartCalls: { failureMessage: "The cart is locked" } } },
    {
      key: "reason-failed",
      label: "Reason didn’t save (enter 10, choose Staff, tap Apply)",
      overrides: { isModalOpen: true, cartCalls: { methodFailures: { addLineItemProperties: "The line properties didn’t save" } } },
    },
    { key: "timed-out", label: "Timed out (enter 10, choose Staff, tap Apply)", overrides: { isModalOpen: true, cartCalls: { delayMs: HOLD_MS } } },
    {
      key: "ineligible",
      label: "Can’t be discounted",
      overrides: { isModalOpen: true, cart: { currency: "USD", lineItems: [GIFT_CARD] }, context: { cartLineItem: GIFT_CARD } },
    },
    { key: "offline", label: "Offline", overrides: { isModalOpen: true, connectivity: "Disconnected" } },
    {
      key: "worst-case",
      label: "Worst case",
      overrides: {
        isModalOpen: true,
        translations: LONG_TRANSLATIONS,
        cart: { currency: "USD", lineItems: [WORST_LINE] },
        context: { cartLineItem: WORST_LINE },
      },
    },
    { key: "worst-case-menu-item", label: "Worst case menu item", overrides: { translations: LONG_TRANSLATIONS } },
  ],
};
