import { describe, expect, it, vi } from "vitest";

import { createWriteQueue, currencyDigits, currencyScale, formatMinor, parseDiscountInput, priceAmounts, readDiscountRefusal, toMinor } from "@/registry/extend-shopify/pos/pos-cart-line-action/src/ActionModal";

const USD = 100;
const JPY = 1;
const KWD = 1000;

describe("discount money", () => {
  it("knows how many decimal places a currency has", () => {
    expect(currencyScale("JPY")).toBe(JPY);
    expect(currencyScale("USD")).toBe(USD);
    expect(currencyScale("KWD")).toBe(KWD);
    expect(currencyScale("")).toBeNull();
  });

  it("discounts one unit, then multiplies by the quantity, so the line total adds up", () => {
    const unitMinor = toMinor(10.01, USD);
    const parsed = parseDiscountInput("33", "percent", unitMinor, USD);

    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const priced = priceAmounts(unitMinor, 3, "USD", USD, parsed.unitAfterMinor);

    expect(priced.after.unit).toBe("$6.71");
    expect(priced.after.line).toBe("$20.13");
    expect(parsed.unitAfterMinor * 3).toBe(toMinor(20.13, USD));
  });

  it("keeps yen in whole numbers and dinars in thousandths", () => {
    const yen = parseDiscountInput("10", "percent", 1000, JPY);
    const dinar = parseDiscountInput("0.1", "amount", toMinor(1.234, KWD), KWD);

    expect(yen.ok && dinar.ok).toBe(true);
    if (!yen.ok || !dinar.ok) return;
    expect(priceAmounts(1000, 3, "JPY", JPY, yen.unitAfterMinor).after).toEqual({ unit: "¥900", line: "¥2,700" });
    expect(formatMinor(dinar.unitAfterMinor, "KWD", KWD)).toBe("KWD\u00a01.134");
    expect(formatMinor(dinar.unitAfterMinor * 2, "KWD", KWD)).toBe("KWD\u00a02.268");
    expect(dinar.apiAmount).toBe("0.100");
    expect(currencyDigits(KWD)).toBe(3);
    expect(currencyDigits(JPY)).toBe(0);
  });

  it("refuses a percent above 100, an amount above the unit price, and too many decimal places", () => {
    expect(parseDiscountInput("100", "percent", 1000, USD).ok).toBe(true);
    expect(parseDiscountInput("100.01", "percent", 1000, USD)).toMatchObject({ ok: false, error: "percent-max" });
    expect(parseDiscountInput("0", "amount", 4800, USD)).toMatchObject({ ok: false, error: "not-above-zero" });
    expect(parseDiscountInput("48.01", "amount", 4800, USD)).toMatchObject({ ok: false, error: "above-unit-price" });
    expect(parseDiscountInput("48", "amount", 4800, USD)).toMatchObject({ ok: true, apiAmount: "48.00", unitAfterMinor: 0 });
    expect(parseDiscountInput("1.5", "amount", 1000, JPY)).toMatchObject({ ok: false, error: "too-many-decimals" });
    expect(parseDiscountInput("10.555", "percent", 1000, USD)).toMatchObject({ ok: false, error: "too-many-decimals" });
    expect(parseDiscountInput("nope", "percent", 1000, USD)).toMatchObject({ ok: false, error: "not-a-number" });
  });

  it("sends a percent to the cart as a plain number, however it was typed", () => {
    expect(parseDiscountInput("010", "percent", 1000, USD)).toMatchObject({ ok: true, apiAmount: "10" });
    expect(parseDiscountInput("10.50", "percent", 1000, USD)).toMatchObject({ ok: true, apiAmount: "10.5" });
    expect(parseDiscountInput("0.25", "percent", 1000, USD)).toMatchObject({ ok: true, apiAmount: "0.25" });
  });

  it("refuses a gift card, a line with no price, and a cart that cannot be changed", () => {
    const line = { uuid: "a", quantity: 1, price: 10, discounts: [], isGiftCard: false, properties: {} };

    const open = { isEditable: true, isInCart: true };

    expect(readDiscountRefusal(line, open)).toBeNull();
    expect(readDiscountRefusal({ ...line, isGiftCard: true }, open)).toBe("gift-card");
    expect(readDiscountRefusal({ ...line, price: undefined }, open)).toBe("no-price");
    expect(readDiscountRefusal(line, { ...open, isEditable: false })).toBe("cart-locked");
    expect(readDiscountRefusal(line, { ...open, isInCart: false })).toBe("line-removed");
  });
});

describe("cart writes", () => {
  it("starts the next write only after the one before it settled, even a slow one", async () => {
    const enqueue = createWriteQueue();
    const order: string[] = [];
    let finishSlow: () => void = () => undefined;

    const slow = enqueue(
      () =>
        new Promise<void>((resolve) => {
          order.push("slow started");
          finishSlow = () => {
            order.push("slow landed");
            resolve();
          };
        }),
    );
    const next = enqueue(async () => {
      order.push("next started");
    });

    await Promise.resolve();
    expect(order).toEqual(["slow started"]);
    finishSlow();
    await Promise.all([slow, next]);
    expect(order).toEqual(["slow started", "slow landed", "next started"]);
  });

  it("still runs the next write after one failed", async () => {
    const enqueue = createWriteQueue();
    const failed = enqueue(() => Promise.reject(new Error("locked")));
    const next = vi.fn(async () => undefined);

    await expect(failed).rejects.toThrow("locked");
    await enqueue(next);

    expect(next).toHaveBeenCalledOnce();
  });
});
