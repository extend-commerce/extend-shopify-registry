import type { Cart, CartApiContent, CartDiscountType, Customer, Discount, LineItem } from "@shopify/ui-extensions/point-of-sale";

import type { SignalFactory } from "./signal";
import type { CartCallSettings, CatalogueVariant, StandInSettings } from "./stand-in-settings";
import { unsupportedMember } from "./unsupported-member";

const CENTS_PER_UNIT = 100;

const EMPTY_CART: Cart = {
  subtotal: "0.00",
  taxTotal: "0.00",
  grandTotal: "0.00",
  currency: "USD",
  cartDiscounts: [],
  lineItems: [],
  properties: {},
};

function formatMoney(amount: number): string {
  return (Math.round(amount * CENTS_PER_UNIT) / CENTS_PER_UNIT).toFixed(2);
}

function sumLineItems(lineItems: readonly LineItem[]): number {
  return lineItems.reduce((total, lineItem) => total + (lineItem.price ?? 0) * lineItem.quantity, 0);
}

/** Recomputes the three totals from the lines and discounts. Tax stays as it was: the preview has no tax rules. */
function withTotals(cart: Cart): Cart {
  const subtotal = sumLineItems(cart.lineItems);
  const discountTotal = cart.cartDiscounts.reduce((total, discount) => total + discount.amount, 0);
  return { ...cart, subtotal: formatMoney(subtotal), grandTotal: formatMoney(Math.max(0, subtotal - discountTotal + Number(cart.taxTotal))) };
}

function describeDiscount(type: CartDiscountType, title: string, amountText: string | undefined, subtotal: number): Discount {
  const amount = Number(amountText ?? 0);
  const value = type === "Percentage" ? (subtotal * amount) / 100 : amount;
  return { amount: Number.isFinite(value) ? value : 0, discountDescription: title, type };
}

function findVariant(catalogue: Readonly<Record<string, CatalogueVariant>>, variantId: number, lookupVariant: StandInSettings["lookupVariant"]): CatalogueVariant {
  const variant = catalogue[String(variantId)] ?? lookupVariant?.(variantId);
  if (!variant) throw new Error(`The preview has no variant ${variantId}. Add it to the scenario's catalogue.`);
  return variant;
}

function waitFor(delayMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

/** The pause and the forced failure of a cart call, before it changes anything. */
async function simulateCall({ delayMs, failureMessage }: CartCallSettings): Promise<void> {
  if (delayMs) await waitFor(delayMs);
  if (failureMessage !== undefined) throw new Error(failureMessage);
}

/** The cart. Five methods work and change the signal. The rest throw, naming themselves. */
export function createCartStandIn(signals: SignalFactory, initial: Partial<Cart>, catalogue: Readonly<Record<string, CatalogueVariant>>, calls: CartCallSettings = {}, lookupVariant?: StandInSettings["lookupVariant"]): CartApiContent {
  const startingCart: Cart = { ...EMPTY_CART, ...initial };
  const current = signals.create<Cart>(initial.subtotal === undefined ? withTotals(startingCart) : startingCart);
  let lineItemCount = current.value.lineItems.length;

  return {
    current,
    async addLineItem(variantId: number, quantity: number): Promise<string> {
      await simulateCall(calls);
      const variant = findVariant(catalogue, variantId, lookupVariant);
      lineItemCount += 1;
      const lineItem: LineItem = {
        uuid: `preview-line-${lineItemCount}`,
        variantId,
        productId: variant.productId,
        title: variant.title,
        price: variant.price,
        quantity,
        discounts: [],
        taxable: false,
        taxLines: [],
        properties: {},
        isGiftCard: false,
      };
      current.value = withTotals({ ...current.value, lineItems: [...current.value.lineItems, lineItem] });
      return lineItem.uuid;
    },
    async applyCartDiscount(type: CartDiscountType, title: string, amount?: string): Promise<void> {
      await simulateCall(calls);
      const discount = describeDiscount(type, title, amount, Number(current.value.subtotal));
      current.value = withTotals({ ...current.value, cartDiscount: discount, cartDiscounts: [...current.value.cartDiscounts, discount] });
    },
    async setCustomer(customer: Customer): Promise<void> {
      await simulateCall(calls);
      current.value = { ...current.value, customer };
    },
    async clearCart(): Promise<void> {
      await simulateCall(calls);
      current.value = withTotals({ ...EMPTY_CART, currency: current.value.currency });
    },
    bulkCartUpdate: unsupportedMember("shopify.cart.bulkCartUpdate"),
    addCartCodeDiscount: unsupportedMember("shopify.cart.addCartCodeDiscount"),
    removeCartDiscount: unsupportedMember("shopify.cart.removeCartDiscount"),
    removeAllDiscounts: unsupportedMember("shopify.cart.removeAllDiscounts"),
    removeCustomer: unsupportedMember("shopify.cart.removeCustomer"),
    addCustomSale: unsupportedMember("shopify.cart.addCustomSale"),
    updateLineItemQuantity: unsupportedMember("shopify.cart.updateLineItemQuantity"),
    removeLineItem: unsupportedMember("shopify.cart.removeLineItem"),
    addCartProperties: unsupportedMember("shopify.cart.addCartProperties"),
    removeCartProperties: unsupportedMember("shopify.cart.removeCartProperties"),
    addLineItemProperties: unsupportedMember("shopify.cart.addLineItemProperties"),
    bulkAddLineItemProperties: unsupportedMember("shopify.cart.bulkAddLineItemProperties"),
    removeLineItemProperties: unsupportedMember("shopify.cart.removeLineItemProperties"),
    setLineItemDiscount: unsupportedMember("shopify.cart.setLineItemDiscount"),
    bulkSetLineItemDiscounts: unsupportedMember("shopify.cart.bulkSetLineItemDiscounts"),
    setAttributedStaff: unsupportedMember("shopify.cart.setAttributedStaff"),
    setAttributedStaffToLineItem: unsupportedMember("shopify.cart.setAttributedStaffToLineItem"),
    removeLineItemDiscount: unsupportedMember("shopify.cart.removeLineItemDiscount"),
    addAddress: unsupportedMember("shopify.cart.addAddress"),
    deleteAddress: unsupportedMember("shopify.cart.deleteAddress"),
    updateDefaultAddress: unsupportedMember("shopify.cart.updateDefaultAddress"),
    addLineItemSellingPlan: unsupportedMember("shopify.cart.addLineItemSellingPlan"),
    removeLineItemSellingPlan: unsupportedMember("shopify.cart.removeLineItemSellingPlan"),
  } satisfies CartApiContent;
}
