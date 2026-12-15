import { describe, expect, it } from "vitest";

import { SAMPLE_CATALOGUE, SAMPLE_LINES } from "@/app/gallery/_extensions/scenarios/sample-stand-in-settings";
import { allocateDiscounts, changeCartLines, computeCartCost, computeDiscountAmount, createMoney, type CartLineContext } from "./cart-model";

const TOTE = "gid://shopify/ProductVariant/1001";
const BEESWAX = "gid://shopify/ProductVariant/1004";

function createContext(): CartLineContext {
  let count = 10;
  return { catalogue: SAMPLE_CATALOGUE, currencyCode: "USD", createLineId: () => `gid://shopify/CartLine/${++count}` };
}

function readQuantities(lines: readonly { id: string; quantity: number }[]): Record<string, number> {
  return Object.fromEntries(lines.map((line) => [line.id, line.quantity]));
}

describe("changeCartLines", () => {
  it("adds a new variant as a new line with its price", () => {
    const outcome = changeCartLines(SAMPLE_LINES, { type: "addCartLine", merchandiseId: BEESWAX, quantity: 2 }, createContext());
    expect(outcome.outcome).toBe("applied");
    if (outcome.outcome !== "applied") return;
    const added = outcome.value.at(-1);
    expect(added?.merchandise.title).toBe("Beeswax wrap, large");
    expect(added?.cost.totalAmount).toEqual({ amount: 28, currencyCode: "USD" });
  });

  it("adds to the quantity of a line that has the same variant", () => {
    const outcome = changeCartLines(SAMPLE_LINES, { type: "addCartLine", merchandiseId: TOTE, quantity: 2 }, createContext());
    if (outcome.outcome !== "applied") throw new Error("expected an applied change");
    expect(outcome.value).toHaveLength(SAMPLE_LINES.length);
    expect(outcome.value[0]?.quantity).toBe(3);
    expect(outcome.value[0]?.cost.totalAmount.amount).toBe(144);
  });

  it("keeps a variant with other attributes as its own line", () => {
    const outcome = changeCartLines(SAMPLE_LINES, { type: "addCartLine", merchandiseId: TOTE, quantity: 1, attributes: [{ key: "gift", value: "yes" }] }, createContext());
    if (outcome.outcome !== "applied") throw new Error("expected an applied change");
    expect(outcome.value).toHaveLength(SAMPLE_LINES.length + 1);
  });

  it("refuses a variant the catalogue does not know, and says how to fix the scenario", () => {
    const outcome = changeCartLines(SAMPLE_LINES, { type: "addCartLine", merchandiseId: "gid://shopify/ProductVariant/9", quantity: 1 }, createContext());
    expect(outcome).toEqual({ outcome: "refused", message: expect.stringContaining("Add it to the scenario's catalogue") });
  });

  it("refuses a quantity that is not a whole number of at least 1", () => {
    for (const quantity of [0, -1, 1.5]) {
      expect(changeCartLines(SAMPLE_LINES, { type: "addCartLine", merchandiseId: TOTE, quantity }, createContext()).outcome).toBe("refused");
    }
  });

  it("refuses a selling plan instead of ignoring it", () => {
    expect(() => changeCartLines(SAMPLE_LINES, { type: "addCartLine", merchandiseId: TOTE, quantity: 1, sellingPlanId: "plan" }, createContext())).toThrow("selling plans");
  });

  it("removes part of a line, and the whole line when the quantity covers it", () => {
    const partly = changeCartLines(SAMPLE_LINES, { type: "removeCartLine", id: "gid://shopify/CartLine/2", quantity: 1 }, createContext());
    if (partly.outcome !== "applied") throw new Error("expected an applied change");
    expect(readQuantities(partly.value)["gid://shopify/CartLine/2"]).toBe(1);
    expect(partly.value[1]?.cost.totalAmount.amount).toBe(18);
    const whole = changeCartLines(SAMPLE_LINES, { type: "removeCartLine", id: "gid://shopify/CartLine/2", quantity: 5 }, createContext());
    if (whole.outcome !== "applied") throw new Error("expected an applied change");
    expect(whole.value.map((line) => line.id)).toEqual(["gid://shopify/CartLine/1", "gid://shopify/CartLine/3"]);
  });

  it("refuses a line the cart does not have", () => {
    expect(changeCartLines(SAMPLE_LINES, { type: "removeCartLine", id: "nope", quantity: 1 }, createContext()).outcome).toBe("refused");
    expect(changeCartLines(SAMPLE_LINES, { type: "updateCartLine", id: "nope", quantity: 1 }, createContext()).outcome).toBe("refused");
  });

  it("updates the quantity, the attributes and the variant of a line", () => {
    const outcome = changeCartLines(SAMPLE_LINES, { type: "updateCartLine", id: "gid://shopify/CartLine/1", quantity: 3, attributes: [{ key: "engraving", value: "H" }], merchandiseId: BEESWAX }, createContext());
    if (outcome.outcome !== "applied") throw new Error("expected an applied change");
    expect(outcome.value[0]).toMatchObject({ quantity: 3, attributes: [{ key: "engraving", value: "H" }], merchandise: { id: BEESWAX }, cost: { totalAmount: { amount: 42 } } });
  });

  it("refuses to update a line to zero and points at removeCartLine", () => {
    const outcome = changeCartLines(SAMPLE_LINES, { type: "updateCartLine", id: "gid://shopify/CartLine/1", quantity: 0 }, createContext());
    expect(outcome).toEqual({ outcome: "refused", message: expect.stringContaining("removeCartLine") });
  });

  it("leaves the lines it was given as they were", () => {
    const before = JSON.stringify(SAMPLE_LINES);
    changeCartLines(SAMPLE_LINES, { type: "removeCartLine", id: "gid://shopify/CartLine/1", quantity: 1 }, createContext());
    expect(JSON.stringify(SAMPLE_LINES)).toBe(before);
  });
});

describe("computeCartCost", () => {
  it("adds the lines, shipping and tax, and takes the discount off the total", () => {
    const cost = computeCartCost({ lines: SAMPLE_LINES, currencyCode: "USD", shippingAmount: 6.5, taxAmount: 8.25, discountTotal: 11.6 });
    expect(cost.subtotalAmount.amount).toBe(116);
    expect(cost.totalAmount.amount).toBe(119.15);
  });

  it("leaves shipping and tax out when the cart has none yet", () => {
    const cost = computeCartCost({ lines: SAMPLE_LINES, currencyCode: "USD", shippingAmount: undefined, taxAmount: undefined, discountTotal: 0 });
    expect(cost.totalShippingAmount).toBeUndefined();
    expect(cost.totalTaxAmount).toBeUndefined();
    expect(cost.totalAmount.amount).toBe(116);
  });

  it("never goes below zero", () => {
    expect(computeCartCost({ lines: [], currencyCode: "USD", shippingAmount: undefined, taxAmount: undefined, discountTotal: 20 }).totalAmount.amount).toBe(0);
  });
});

describe("discounts", () => {
  it("takes a percentage or a fixed amount, never more than the subtotal", () => {
    expect(computeDiscountAmount({ percentage: 10 }, 116)).toBe(11.6);
    expect(computeDiscountAmount({ amount: 5 }, 116)).toBe(5);
    expect(computeDiscountAmount({ amount: 500 }, 116)).toBe(116);
  });

  it("allocates only the codes it has a rule for", () => {
    const allocations = allocateDiscounts(["WELCOME10", "UNKNOWN"], { WELCOME10: { percentage: 10 } }, 116, "USD");
    expect(allocations).toEqual([{ type: "code", code: "WELCOME10", discountedAmount: createMoney(11.6, "USD") }]);
  });
});
