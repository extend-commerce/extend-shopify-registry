import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

const REQUEST_TIMEOUT_MS = 10_000;
const PERCENT_MAX = 100;
const MIN_EXCLUSIVE = 0;
const PERCENT_PLACES = 2;
const PERCENT_SCALE = 100;
const PERCENT_WHOLE = PERCENT_SCALE * PERCENT_MAX;
// The property key the reason is stored under. The value is the reason key, not the translated label.
const REASON_PROPERTY = "discount_reason";

const REASONS = [
  { key: "damaged", labelKey: "reason_damaged" },
  { key: "loyalty", labelKey: "reason_loyalty" },
  { key: "price_match", labelKey: "reason_price_match" },
  { key: "staff", labelKey: "reason_staff" },
] as const;

type ReasonKey = (typeof REASONS)[number]["key"];
type DiscountKind = "percent" | "amount";
type DiscountType = "Percentage" | "FixedAmount";

type LineDiscount = { amount: number; type?: string; discountDescription?: string };

type CartLine = {
  uuid: string;
  title?: string;
  price?: number;
  quantity: number;
  discounts: LineDiscount[];
  isGiftCard: boolean;
  properties: { [key: string]: string };
};

export type DiscountError = "not-a-number" | "not-above-zero" | "percent-max" | "too-many-decimals" | "above-unit-price";

export type DiscountRefusal = "gift-card" | "no-price" | "cart-locked" | "line-removed";

type ParsedDiscount =
  | { ok: true; type: DiscountType; apiAmount: string; unitAfterMinor: number }
  | { ok: false; error: DiscountError };

type ApplyFailure = { status: "failed" | "reason" | "replace"; reason: string };

type PricedLine = { unit: string; line: string };

// A request that hangs would leave the button spinning. The timer rejects, and the cart call itself keeps running.
class CartRequestError extends Error {}

export default async () => {
  render(<Extension />, document.body);
};

function isReasonKey(value: string): value is ReasonKey {
  return REASONS.some((reason) => reason.key === value);
}

/** The currency's minor-unit scale: 1 for JPY, 100 for USD, 1000 for KWD. Null when the code is not a currency. */
export function currencyScale(currency: string): number | null {
  try {
    const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
    if (digits === undefined || !Number.isInteger(digits) || digits < 0) return null;
    return 10 ** digits;
  } catch {
    return null;
  }
}

export function currencyDigits(scale: number): number {
  return Math.round(Math.log10(scale));
}

/** Whole minor units. 19.99 dollars is 1999, 1000 yen is 1000, 1.234 dinars is 1234. */
export function toMinor(amount: number, scale: number): number {
  return Math.round(amount * scale);
}

export function formatMinor(minor: number, currency: string, scale: number): string {
  const digits = currencyDigits(scale);
  return new Intl.NumberFormat("en", { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(minor / scale);
}

function formatPlainAmount(minor: number, scale: number): string {
  return (minor / scale).toFixed(currencyDigits(scale));
}

// "10" at 2 places is 1000, "10.5" is 1050. Null when the text is not a plain number or has more places than allowed.
function scaleInteger(raw: string, places: number): number | null {
  if (!/^\d+(\.\d+)?$/.test(raw)) return null;
  const [whole, fraction = ""] = raw.split(".");
  if (fraction.length > places) return null;
  const padded = fraction.padEnd(places, "0");
  return Number(whole) * 10 ** places + (padded === "" ? 0 : Number(padded));
}

// 1000 hundredths is "10", 1050 is "10.5", so "010" and "10.00" reach the cart as plain "10".
function formatPercent(percentHundredths: number): string {
  return String(percentHundredths / PERCENT_SCALE);
}

// Discount the unit, then the line total is that unit times the quantity, so the two figures on screen always agree.
function unitAfterPercent(unitMinor: number, percentHundredths: number): number {
  return Math.round((unitMinor * (PERCENT_WHOLE - percentHundredths)) / PERCENT_WHOLE);
}

export function priceAmounts(unitMinor: number, quantity: number, currency: string, scale: number, unitAfterMinor: number): { before: PricedLine; after: PricedLine } {
  return {
    before: { unit: formatMinor(unitMinor, currency, scale), line: formatMinor(unitMinor * quantity, currency, scale) },
    after: { unit: formatMinor(unitAfterMinor, currency, scale), line: formatMinor(unitAfterMinor * quantity, currency, scale) },
  };
}

/** Above 0, at most 100 percent, at most the unit price, and no more decimal places than the currency has. A percent allows two. */
export function parseDiscountInput(raw: string, kind: DiscountKind, unitMinor: number, scale: number): ParsedDiscount {
  const text = raw.trim();
  if (!/^\d+(\.\d+)?$/.test(text)) return { ok: false, error: "not-a-number" };
  const places = kind === "percent" ? PERCENT_PLACES : currencyDigits(scale);
  const scaled = scaleInteger(text, places);
  if (scaled === null) return { ok: false, error: "too-many-decimals" };
  if (scaled <= MIN_EXCLUSIVE) return { ok: false, error: "not-above-zero" };
  if (kind === "percent") {
    if (scaled > PERCENT_WHOLE) return { ok: false, error: "percent-max" };
    return { ok: true, type: "Percentage", apiAmount: formatPercent(scaled), unitAfterMinor: unitAfterPercent(unitMinor, scaled) };
  }
  if (scaled > unitMinor) return { ok: false, error: "above-unit-price" };
  return { ok: true, type: "FixedAmount", apiAmount: formatPlainAmount(scaled, scale), unitAfterMinor: unitMinor - scaled };
}

// `editable` omitted means the cart can be changed. A gift card and a line with no price have nothing to discount.
export function readDiscountRefusal(line: CartLine, { isEditable, isInCart }: { isEditable: boolean; isInCart: boolean }): DiscountRefusal | null {
  if (!isInCart) return "line-removed";
  if (!isEditable) return "cart-locked";
  if (line.isGiftCard) return "gift-card";
  if (line.price === undefined) return "no-price";
  return null;
}

function toCartLine(line: CartLine): CartLine {
  return {
    uuid: line.uuid,
    title: line.title,
    price: line.price,
    quantity: line.quantity,
    discounts: line.discounts.map((discount) => ({ amount: discount.amount, type: discount.type, discountDescription: discount.discountDescription })),
    isGiftCard: line.isGiftCard,
    properties: { ...line.properties },
  };
}

/** Runs cart writes one at a time, in the order they were sent. A write that gave up waiting is still in flight, so the next waits for it to settle. */
export function createWriteQueue(): (write: () => Promise<void>) => Promise<void> {
  let tail: Promise<unknown> = Promise.resolve();
  return (write) => {
    const started = tail.then(write);
    tail = started.then(
      () => undefined,
      () => undefined,
    );
    return started;
  };
}

function withTimeout<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new CartRequestError(shopify.i18n.translate("reason_timeout"))), REQUEST_TIMEOUT_MS);
    request.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

function describeFailure(error: unknown): string {
  if (error instanceof CartRequestError) return error.message;
  if (error instanceof Error && error.message !== "") return error.message;
  return shopify.i18n.translate("reason_unexpected");
}

function itemName(line: CartLine): string {
  const title = line.title?.trim();
  return title ? title : shopify.i18n.translate("item_fallback");
}

function reasonLabel(key: ReasonKey): string {
  const reason = REASONS.find((candidate) => candidate.key === key);
  return shopify.i18n.translate(reason ? reason.labelKey : "reason_staff");
}

function describeExisting(line: CartLine, currency: string, scale: number): string | null {
  const [discount] = line.discounts;
  if (!discount) return null;
  const { i18n } = shopify;
  const title = discount.discountDescription;
  if (discount.type === "Percentage") {
    return title ? i18n.translate("existing_percent_titled", { percent: discount.amount, reason: title }) : i18n.translate("existing_percent", { percent: discount.amount });
  }
  if (discount.type === "FixedAmount") {
    const amount = formatMinor(toMinor(discount.amount, scale), currency, scale);
    return title ? i18n.translate("existing_amount_titled", { amount, reason: title }) : i18n.translate("existing_amount", { amount });
  }
  return i18n.translate("existing_other");
}

function useIsConnected(): boolean {
  const [isConnected, setIsConnected] = useState(shopify.connectivity.current.value.internetConnected === "Connected");
  useEffect(() => shopify.connectivity.current.subscribe((state) => setIsConnected(state.internetConnected === "Connected")), []);
  return isConnected;
}

function useCartFacts(): { currency: string; isEditable: boolean } {
  const read = () => {
    const cart = shopify.cart.current.value;
    return { currency: cart.currency, isEditable: cart.editable !== false };
  };
  const [facts, setFacts] = useState(read);
  useEffect(() => shopify.cart.current.subscribe(() => setFacts(read())), []);
  return facts;
}

// The line as the cart has it now. A line staff removed while the modal was open stays on screen as it was, flagged.
function useCartLine(initial: CartLine): { line: CartLine; isInCart: boolean } {
  const [state, setState] = useState({ line: initial, isInCart: true });
  useEffect(
    () =>
      shopify.cart.current.subscribe((cart) => {
        const live = cart.lineItems.find((candidate) => candidate.uuid === initial.uuid);
        setState((previous) => (live ? { line: toCartLine(live), isInCart: true } : { line: previous.line, isInCart: false }));
      }),
    [initial.uuid],
  );
  return state;
}

function translateError(error: DiscountError, kind: DiscountKind, currency: string, scale: number, unitMinor: number): string {
  const { i18n } = shopify;
  if (error === "not-a-number") return i18n.translate("error_not_a_number");
  if (error === "not-above-zero") return i18n.translate("error_above_zero", { min: MIN_EXCLUSIVE });
  if (error === "percent-max") return i18n.translate("error_percent_max", { max: PERCENT_MAX });
  if (error === "above-unit-price") return i18n.translate("error_above_unit", { price: formatMinor(unitMinor, currency, scale) });
  if (kind === "percent") return i18n.translate("error_percent_decimals", { count: PERCENT_PLACES });
  return i18n.translate("error_decimals", { count: currencyDigits(scale), currency });
}

function refusalText(refusal: DiscountRefusal): string {
  const { i18n } = shopify;
  if (refusal === "gift-card") return i18n.translate("refusal_gift_card");
  if (refusal === "no-price") return i18n.translate("refusal_no_price");
  if (refusal === "line-removed") return i18n.translate("refusal_line_removed");
  return i18n.translate("refusal_cart_locked");
}

function OfflineView() {
  const { i18n } = shopify;
  return (
    <s-empty-state heading={i18n.translate("offline_heading")} subheading={i18n.translate("offline_body")}>
      <s-icon slot="graphic" type="info" />
    </s-empty-state>
  );
}

function FailureBanner({ failure }: { failure: ApplyFailure }) {
  const { i18n } = shopify;
  if (failure.status === "replace") {
    return (
      <s-banner tone="critical" heading={i18n.translate("failed_heading")}>
        {i18n.translate("replace_failed_body", { reason: failure.reason })}
      </s-banner>
    );
  }
  if (failure.status === "reason") {
    return (
      <s-banner tone="warning" heading={i18n.translate("reason_failed_heading")}>
        {i18n.translate("reason_failed_body", { reason: failure.reason })}
      </s-banner>
    );
  }
  return (
    <s-banner tone="critical" heading={i18n.translate("failed_heading")}>
      {i18n.translate("failed_body", { reason: failure.reason })}
    </s-banner>
  );
}

function PriceLines({ before, after, quantity }: { before: PricedLine; after: PricedLine | null; quantity: number }) {
  const { i18n } = shopify;
  return (
    <s-stack gap="small">
      <s-text>{i18n.translate("price_before", { unit: before.unit, line: before.line, quantity })}</s-text>
      {after === null ? null : <s-text>{i18n.translate("price_after", { unit: after.unit, line: after.line, quantity })}</s-text>}
    </s-stack>
  );
}

function Extension() {
  const { i18n } = shopify;
  const initialLine = toCartLine(shopify.cartLineItem);
  const { line, isInCart } = useCartLine(initialLine);
  const queueWrite = useRef(createWriteQueue()).current;
  const isConnected = useIsConnected();
  const { currency, isEditable } = useCartFacts();
  const scale = currencyScale(currency);
  const refusal = readDiscountRefusal(line, { isEditable, isInCart });
  const [kind, setKind] = useState<DiscountKind>("percent");
  const [raw, setRaw] = useState("");
  const [reason, setReason] = useState<ReasonKey | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [failure, setFailure] = useState<ApplyFailure | null>(null);

  const unitMinor = scale !== null && line.price !== undefined ? toMinor(line.price, scale) : null;
  const parsed = scale !== null && unitMinor !== null ? parseDiscountInput(raw, kind, unitMinor, scale) : null;
  const canApply = isConnected && refusal === null && scale !== null && parsed?.ok === true && reason !== null && !isApplying;
  const fieldError = raw.trim() === "" || parsed === null || parsed.ok || scale === null ? undefined : translateError(parsed.error, kind, currency, scale, unitMinor ?? 0);
  const priced = scale !== null && unitMinor !== null ? priceAmounts(unitMinor, line.quantity, currency, scale, parsed?.ok ? parsed.unitAfterMinor : unitMinor) : null;
  const existing = scale === null ? null : describeExisting(line, currency, scale);

  function enqueueWrite(write: () => Promise<void>): Promise<void> {
    return withTimeout(queueWrite(write));
  }

  async function apply() {
    if (!canApply || parsed === null || !parsed.ok || reason === null || unitMinor === null || scale === null) return;
    const minor = unitMinor;
    const moneyScale = scale;
    setIsApplying(true);
    setFailure(null);
    const hadDiscount = line.discounts.length > 0;
    try {
      // The docs do not say whether a new discount replaces the old one or adds to it, so an old one is removed first.
      if (hadDiscount) await enqueueWrite(() => shopify.cart.removeLineItemDiscount(line.uuid));
      await enqueueWrite(() => shopify.cart.setLineItemDiscount(line.uuid, parsed.type, reasonLabel(reason), parsed.apiAmount));
    } catch (error) {
      setFailure({ status: hadDiscount ? "replace" : "failed", reason: describeFailure(error) });
      setIsApplying(false);
      return;
    }
    try {
      await enqueueWrite(() => shopify.cart.addLineItemProperties(line.uuid, { [REASON_PROPERTY]: reason }));
    } catch (error) {
      setFailure({ status: "reason", reason: describeFailure(error) });
      setIsApplying(false);
      return;
    }
    const name = itemName(line);
    const takenOff = formatMinor(minor - parsed.unitAfterMinor, currency, moneyScale);
    const toast = parsed.type === "Percentage" ? i18n.translate("toast_percent", { percent: parsed.apiAmount, item: name }) : i18n.translate("toast_amount", { amount: takenOff, item: name });
    shopify.toast.show(toast);
    window.close();
  }

  function renderBody() {
    if (!isConnected) return <OfflineView />;
    if (scale === null) return <s-text>{i18n.translate("currency_unsupported")}</s-text>;
    if (refusal !== null) return <s-text>{refusalText(refusal)}</s-text>;
    return (
      <s-stack gap="base">
        {failure === null ? null : <FailureBanner failure={failure} />}
        <s-text type="strong">{itemName(line)}</s-text>
        {priced === null ? null : <PriceLines before={priced.before} after={parsed?.ok ? priced.after : null} quantity={line.quantity} />}
        {existing === null ? null : <s-text>{existing}</s-text>}
        <s-section heading={i18n.translate("kind_heading")}>
          <s-choice-list
            values={[kind]}
            onChange={(event) => {
              const next = event.currentTarget.values?.[0];
              if (next !== "percent" && next !== "amount") return;
              setKind(next);
              setRaw("");
              setFailure(null);
            }}
          >
            <s-choice value="percent">{i18n.translate("kind_percent")}</s-choice>
            <s-choice value="amount">{i18n.translate("kind_amount")}</s-choice>
          </s-choice-list>
        </s-section>
        <s-number-field
          controls="none"
          inputMode="decimal"
          label={i18n.translate(kind === "percent" ? "value_label_percent" : "value_label_amount")}
          details={
            kind === "percent" || unitMinor === null
              ? i18n.translate("value_details_percent", { min: MIN_EXCLUSIVE, max: PERCENT_MAX })
              : i18n.translate("value_details_amount", { min: MIN_EXCLUSIVE, price: formatMinor(unitMinor, currency, scale) })
          }
          error={fieldError}
          value={raw}
          onInput={(event) => {
            setRaw(event.currentTarget.value ?? "");
            setFailure(null);
          }}
        />
        <s-section heading={i18n.translate("reason_heading")}>
          <s-choice-list
            values={reason === null ? [] : [reason]}
            onChange={(event) => {
              const next = event.currentTarget.values?.[0];
              setReason(next !== undefined && isReasonKey(next) ? next : null);
              setFailure(null);
            }}
          >
            {REASONS.map((entry) => (
              <s-choice key={entry.key} value={entry.key}>
                {i18n.translate(entry.labelKey)}
              </s-choice>
            ))}
          </s-choice-list>
        </s-section>
      </s-stack>
    );
  }

  return (
    <s-page heading={i18n.translate("modal_heading")}>
      <s-button slot="secondary-actions" variant="primary" loading={isApplying} disabled={!canApply} onClick={apply}>
        {i18n.translate("apply_button")}
      </s-button>
      <s-scroll-box>
        <s-box padding="base">{renderBody()}</s-box>
      </s-scroll-box>
    </s-page>
  );
}
