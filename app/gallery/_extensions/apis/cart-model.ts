import type { Attribute, CartDiscountAllocation, CartLine, CartLineChange, CurrencyCode, Money } from "@shopify/ui-extensions/checkout";

import type { CatalogueVariant, DiscountCodeRule } from "./extension-stand-in-settings";

const CENTS_PER_UNIT = 100;
const PERCENT = 100;

/** An answer from a pure change: the new state, or the reason Shopify would resolve with `type: "error"`. */
export type ChangeOutcome<T> = { outcome: "applied"; value: T } | { outcome: "refused"; message: string };

export function roundMoney(amount: number): number {
  return Math.round(amount * CENTS_PER_UNIT) / CENTS_PER_UNIT;
}

export function createMoney(amount: number, currencyCode: CurrencyCode): Money {
  return { amount: roundMoney(amount), currencyCode };
}

function areAttributesEqual(left: readonly Attribute[], right: readonly Attribute[]): boolean {
  return left.length === right.length && left.every((attribute, index) => attribute.key === right[index]?.key && attribute.value === right[index]?.value);
}

function readUnitPrice(line: CartLine): number {
  return line.quantity === 0 ? 0 : line.cost.totalAmount.amount / line.quantity;
}

function withQuantity(line: CartLine, quantity: number): CartLine {
  return { ...line, quantity, cost: { totalAmount: createMoney(readUnitPrice(line) * quantity, line.cost.totalAmount.currencyCode) } };
}

export function createCartLine(id: string, variant: CatalogueVariant, quantity: number, attributes: Attribute[], currencyCode: CurrencyCode): CartLine {
  return {
    id,
    merchandise: variant.merchandise,
    quantity,
    cost: { totalAmount: createMoney(variant.price * quantity, currencyCode) },
    attributes,
    discountAllocations: [],
    lineComponents: [],
    parentRelationship: null,
  };
}

export interface CartLineContext {
  catalogue: Readonly<Record<string, CatalogueVariant>>;
  currencyCode: CurrencyCode;
  /** An id for a line the change creates. */
  createLineId(): string;
}

function findVariant(merchandiseId: string, context: CartLineContext): CatalogueVariant | string {
  return context.catalogue[merchandiseId] ?? `The merchandise ${merchandiseId} is not in the preview's catalogue. Add it to the scenario's catalogue.`;
}

function addCartLine(lines: readonly CartLine[], change: Extract<CartLineChange, { type: "addCartLine" }>, context: CartLineContext): ChangeOutcome<CartLine[]> {
  if (change.sellingPlanId !== undefined || change.parent !== undefined) throw new Error("The preview does not draw selling plans or bundle parents. Check addCartLine with them on a store.");
  if (!Number.isInteger(change.quantity) || change.quantity < 1) return { outcome: "refused", message: "The quantity of a line to add must be a whole number of at least 1." };
  const variant = findVariant(change.merchandiseId, context);
  if (typeof variant === "string") return { outcome: "refused", message: variant };
  const attributes = change.attributes ?? [];
  const existing = lines.find((line) => line.merchandise.id === change.merchandiseId && areAttributesEqual(line.attributes, attributes));
  if (existing) return { outcome: "applied", value: lines.map((line) => (line === existing ? withQuantity(line, line.quantity + change.quantity) : line)) };
  return { outcome: "applied", value: [...lines, createCartLine(context.createLineId(), variant, change.quantity, attributes, context.currencyCode)] };
}

function removeCartLine(lines: readonly CartLine[], change: Extract<CartLineChange, { type: "removeCartLine" }>): ChangeOutcome<CartLine[]> {
  const target = lines.find((line) => line.id === change.id);
  if (!target) return { outcome: "refused", message: `The cart has no line ${change.id}.` };
  if (!Number.isInteger(change.quantity) || change.quantity < 1) return { outcome: "refused", message: "The quantity of a line to remove must be a whole number of at least 1." };
  if (change.quantity >= target.quantity) return { outcome: "applied", value: lines.filter((line) => line !== target) };
  return { outcome: "applied", value: lines.map((line) => (line === target ? withQuantity(line, line.quantity - change.quantity) : line)) };
}

function updateCartLine(lines: readonly CartLine[], change: Extract<CartLineChange, { type: "updateCartLine" }>, context: CartLineContext): ChangeOutcome<CartLine[]> {
  if (change.sellingPlanId !== undefined || change.parent !== undefined) throw new Error("The preview does not draw selling plans or bundle parents. Check updateCartLine with them on a store.");
  const target = lines.find((line) => line.id === change.id);
  if (!target) return { outcome: "refused", message: `The cart has no line ${change.id}.` };
  if (change.quantity !== undefined && (!Number.isInteger(change.quantity) || change.quantity < 1)) return { outcome: "refused", message: "The quantity of a line to update must be a whole number of at least 1. Use removeCartLine to take a line out." };
  const swapped = change.merchandiseId === undefined ? target : swapMerchandise(target, change.merchandiseId, context);
  if (typeof swapped === "string") return { outcome: "refused", message: swapped };
  const quantity = change.quantity ?? swapped.quantity;
  const updated: CartLine = { ...withQuantity(swapped, quantity), attributes: change.attributes ?? swapped.attributes };
  return { outcome: "applied", value: lines.map((line) => (line === target ? updated : line)) };
}

function swapMerchandise(line: CartLine, merchandiseId: string, context: CartLineContext): CartLine | string {
  const variant = findVariant(merchandiseId, context);
  if (typeof variant === "string") return variant;
  return { ...line, merchandise: variant.merchandise, cost: { totalAmount: createMoney(variant.price * line.quantity, context.currencyCode) } };
}

/** Applies one cart line change to the lines. Pure, so the answer for every change type tests without a stand-in. */
export function changeCartLines(lines: readonly CartLine[], change: CartLineChange, context: CartLineContext): ChangeOutcome<CartLine[]> {
  if (change.type === "addCartLine") return addCartLine(lines, change, context);
  if (change.type === "removeCartLine") return removeCartLine(lines, change);
  return updateCartLine(lines, change, context);
}

export interface CartCostInput {
  lines: readonly CartLine[];
  currencyCode: CurrencyCode;
  shippingAmount: number | undefined;
  taxAmount: number | undefined;
  discountTotal: number;
}

export interface CartCostAmounts {
  subtotalAmount: Money;
  totalShippingAmount: Money | undefined;
  totalTaxAmount: Money | undefined;
  totalAmount: Money;
}

/** The four figures `shopify.cost` gives. The total is never below zero. */
export function computeCartCost({ lines, currencyCode, shippingAmount, taxAmount, discountTotal }: CartCostInput): CartCostAmounts {
  const subtotal = lines.reduce((sum, line) => sum + line.cost.totalAmount.amount, 0);
  const total = Math.max(0, subtotal + (shippingAmount ?? 0) + (taxAmount ?? 0) - discountTotal);
  return {
    subtotalAmount: createMoney(subtotal, currencyCode),
    totalShippingAmount: shippingAmount === undefined ? undefined : createMoney(shippingAmount, currencyCode),
    totalTaxAmount: taxAmount === undefined ? undefined : createMoney(taxAmount, currencyCode),
    totalAmount: createMoney(total, currencyCode),
  };
}

/** What a code takes off a subtotal. Never more than the subtotal. */
export function computeDiscountAmount(rule: DiscountCodeRule, subtotal: number): number {
  const raw = rule.percentage === undefined ? (rule.amount ?? 0) : (subtotal * rule.percentage) / PERCENT;
  return roundMoney(Math.min(Math.max(raw, 0), subtotal));
}

export function allocateDiscounts(codes: readonly string[], rules: Readonly<Record<string, DiscountCodeRule>>, subtotal: number, currencyCode: CurrencyCode): CartDiscountAllocation[] {
  return codes.flatMap((code) => {
    const rule = rules[code];
    return rule ? [{ type: "code" as const, code, discountedAmount: createMoney(computeDiscountAmount(rule, subtotal), currencyCode) }] : [];
  });
}
