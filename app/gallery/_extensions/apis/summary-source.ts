import type { CartDiscountAllocation, CartLine, CurrencyCode, Money, ReadonlySignalLike } from "@shopify/ui-extensions/checkout";

/** The part of a cart line the host's order summary draws. A checkout cart line and an order's line both fit it. */
export type SummaryLineSource = Pick<CartLine, "id" | "merchandise" | "quantity" | "cost">;

/** The signals of one stand-in that the host's own order summary follows, so what it shows agrees with what the extension changed. */
export interface SummarySource {
  currencyCode: CurrencyCode;
  lines: ReadonlySignalLike<readonly SummaryLineSource[]>;
  subtotalAmount: ReadonlySignalLike<Money>;
  totalShippingAmount: ReadonlySignalLike<Money | undefined>;
  totalTaxAmount: ReadonlySignalLike<Money | undefined>;
  totalAmount: ReadonlySignalLike<Money>;
  discountAllocations: ReadonlySignalLike<readonly CartDiscountAllocation[]>;
  note: ReadonlySignalLike<string | undefined>;
}

export interface SummaryLine {
  id: string;
  title: string;
  subtitle: string | undefined;
  imageUrl: string | undefined;
  quantity: number;
  totalAmount: Money;
}

/** Plain data for the host to draw. */
export interface SummaryView {
  currencyCode: CurrencyCode;
  lines: SummaryLine[];
  subtotalAmount: Money;
  totalShippingAmount: Money | undefined;
  totalTaxAmount: Money | undefined;
  totalAmount: Money;
  discounts: { label: string; amount: Money }[];
  note: string | undefined;
}

function describeAllocation(allocation: CartDiscountAllocation): string {
  return allocation.type === "code" ? allocation.code : allocation.title;
}

function toSummaryLine(line: SummaryLineSource): SummaryLine {
  return {
    id: line.id,
    title: line.merchandise.title,
    subtitle: line.merchandise.subtitle,
    imageUrl: line.merchandise.image?.url,
    quantity: line.quantity,
    totalAmount: line.cost.totalAmount,
  };
}

export function readSummary(source: SummarySource): SummaryView {
  return {
    currencyCode: source.currencyCode,
    lines: source.lines.value.map(toSummaryLine),
    subtotalAmount: source.subtotalAmount.value,
    totalShippingAmount: source.totalShippingAmount.value,
    totalTaxAmount: source.totalTaxAmount.value,
    totalAmount: source.totalAmount.value,
    discounts: source.discountAllocations.value.map((allocation) => ({ label: describeAllocation(allocation), amount: allocation.discountedAmount })),
    note: source.note.value,
  };
}

/** Calls `listener` at once and after every change to the cart, order or note. Returns the unsubscribe. */
export function observeSummary(source: SummarySource, listener: (view: SummaryView) => void): () => void {
  const signals = [source.lines, source.subtotalAmount, source.totalShippingAmount, source.totalTaxAmount, source.totalAmount, source.discountAllocations, source.note];
  const unsubscribes = signals.map((signal) => signal.subscribe(() => listener(readSummary(source))));
  return () => {
    for (const unsubscribe of unsubscribes) unsubscribe();
  };
}
