import type {
  CartDiscountAllocation,
  CartDiscountCode,
  CheckoutApi,
  ExtensionTarget,
  OrderConfirmationApi,
  StandardApi,
} from "@shopify/ui-extensions/checkout";

import { createI18nStandIn, type PreviewI18n } from "../../_pos/apis/translate-stand-in";
import type { SignalFactory } from "../../_pos/apis/signal";
import { allocateDiscounts, changeCartLines, computeCartCost } from "./cart-model";
import { APPLIED, runWrite } from "./change-simulation";
import type { ExtensionStandInSettings } from "./extension-stand-in-settings";
import { createCheckoutLocalization, createExtensionMember, createExtensionStorage, createSessionToken } from "./platform-stand-ins";
import { createSubscribableSignal } from "./subscribable-signal";
import type { SummarySource } from "./summary-source";

const PREVIEW_CART_ID = "gid://shopify/Cart/preview";
const PREVIEW_VERSION = "preview";

type ReadMembers = Pick<
  StandardApi,
  "instructions" | "lines" | "cost" | "note" | "attributes" | "appMetafields" | "discountCodes" | "discountAllocations" | "settings" | "localization" | "storage" | "sessionToken" | "shop" | "extension" | "query" | "version" | "buyerIdentity" | "shippingAddress"
> & { i18n: PreviewI18n };

type WriteMembers = Pick<CheckoutApi, "applyCartLinesChange" | "applyNoteChange" | "applyMetafieldChange" | "applyAttributeChange" | "applyDiscountCodeChange">;

/** The `shopify` of a checkout step target: the reads and the five writes the preview draws. */
export type CheckoutShopify = ReadMembers & WriteMembers;

/** The `shopify` of a thank-you target: the same reads, `orderConfirmation`, and no writes. */
export type ThankYouShopify = ReadMembers & OrderConfirmationApi;

/** What the host adds to a stand-in: the signals its own order summary follows. */
export interface CheckoutStandIn<Shopify> {
  shopify: Shopify;
  summary: SummarySource;
}

interface CheckoutModel {
  reads: ReadMembers;
  writes: WriteMembers;
  summary: SummarySource;
}

function createBuyerIdentity(signals: SignalFactory, settings: ExtensionStandInSettings): StandardApi["buyerIdentity"] {
  const identity = settings.buyerIdentity;
  if (!identity) return undefined;
  return {
    customer: createSubscribableSignal(signals, identity.customer),
    email: createSubscribableSignal(signals, identity.email),
    phone: createSubscribableSignal(signals, identity.phone),
    purchasingCompany: createSubscribableSignal(signals, undefined),
  };
}

function createCheckoutModel(signals: SignalFactory, settings: ExtensionStandInSettings, fetchQuery: ReadMembers["query"], readTarget: () => ExtensionTarget): CheckoutModel {
  const { currencyCode } = settings.localization;
  const sig = <T>(initial: T) => createSubscribableSignal(signals, initial);
  const lines = sig(settings.lines);
  const note = sig(settings.note);
  const attributes = sig(settings.attributes);
  const appMetafields = sig(settings.appMetafields);
  const discountCodes = sig<CartDiscountCode[]>(settings.appliedDiscountCodes.map((code) => ({ code })));
  const discountAllocations = sig<CartDiscountAllocation[]>([]);
  const instructions = sig(settings.instructions);
  const initialCost = computeCartCost({ lines: settings.lines, currencyCode, shippingAmount: settings.shippingAmount, taxAmount: settings.taxAmount, discountTotal: 0 });
  const cost = {
    subtotalAmount: sig(initialCost.subtotalAmount),
    totalShippingAmount: sig(initialCost.totalShippingAmount),
    totalTaxAmount: sig(initialCost.totalTaxAmount),
    totalAmount: sig(initialCost.totalAmount),
  };
  let lineCount = settings.lines.length;

  // Lines, codes and fixed shipping and tax decide every figure, so each write ends by recomputing all of them.
  function recalculate(): void {
    const subtotal = lines.value.reduce((sum, line) => sum + line.cost.totalAmount.amount, 0);
    const allocations = allocateDiscounts(
      discountCodes.value.map(({ code }) => code),
      settings.discountRules,
      subtotal,
      currencyCode,
    );
    const discountTotal = allocations.reduce((sum, allocation) => sum + allocation.discountedAmount.amount, 0);
    const next = computeCartCost({ lines: lines.value, currencyCode, shippingAmount: settings.shippingAmount, taxAmount: settings.taxAmount, discountTotal });
    discountAllocations.value = allocations;
    cost.subtotalAmount.value = next.subtotalAmount;
    cost.totalShippingAmount.value = next.totalShippingAmount;
    cost.totalTaxAmount.value = next.totalTaxAmount;
    cost.totalAmount.value = next.totalAmount;
  }
  recalculate();

  const reads: ReadMembers = {
    instructions,
    lines,
    cost,
    note,
    attributes,
    appMetafields,
    discountCodes,
    discountAllocations,
    settings: sig(settings.settings),
    localization: createCheckoutLocalization(signals, settings.localization),
    storage: createExtensionStorage(settings.storedValues),
    sessionToken: createSessionToken(),
    shop: settings.shop,
    extension: createExtensionMember(signals, settings.capabilities, readTarget),
    query: fetchQuery,
    version: PREVIEW_VERSION,
    buyerIdentity: createBuyerIdentity(signals, settings),
    shippingAddress: sig(settings.shippingAddress),
    i18n: createI18nStandIn(settings.translations),
  };

  const writes: WriteMembers = {
    applyCartLinesChange: (change) => {
      const { lines: lineInstructions } = instructions.value;
      const gate = {
        addCartLine: { path: "lines.canAddCartLine", isAllowed: lineInstructions.canAddCartLine },
        removeCartLine: { path: "lines.canRemoveCartLine", isAllowed: lineInstructions.canRemoveCartLine },
        updateCartLine: { path: "lines.canUpdateCartLine", isAllowed: lineInstructions.canUpdateCartLine },
      }[change.type];
      return runWrite({
        behaviour: settings.changes.cartLines,
        instruction: gate,
        apply() {
          const outcome = changeCartLines(lines.value, change, {
            catalogue: settings.catalogue,
            currencyCode,
            createLineId: () => `gid://shopify/CartLine/preview-${++lineCount}`,
          });
          if (outcome.outcome === "refused") return outcome;
          lines.value = outcome.value;
          recalculate();
          return APPLIED;
        },
      });
    },
    applyNoteChange: (change) =>
      runWrite({
        behaviour: settings.changes.note,
        instruction: { path: "notes.canUpdateNote", isAllowed: instructions.value.notes.canUpdateNote },
        apply() {
          note.value = change.type === "updateNote" ? change.note : undefined;
          return APPLIED;
        },
      }),
    applyAttributeChange: (change) =>
      runWrite({
        behaviour: settings.changes.attribute,
        instruction: { path: "attributes.canUpdateAttributes", isAllowed: instructions.value.attributes.canUpdateAttributes },
        apply() {
          const others = attributes.value.filter((attribute) => attribute.key !== change.key);
          attributes.value = change.type === "updateAttribute" ? [...others, { key: change.key, value: change.value }] : others;
          return APPLIED;
        },
      }),
    applyMetafieldChange: (change) => {
      const { metafields } = instructions.value;
      return runWrite({
        behaviour: settings.changes.metafield,
        instruction: change.type === "updateCartMetafield" ? { path: "metafields.canSetCartMetafields", isAllowed: metafields.canSetCartMetafields } : { path: "metafields.canDeleteCartMetafield", isAllowed: metafields.canDeleteCartMetafield },
        apply() {
          const key = change.type === "updateCartMetafield" ? change.metafield.key : change.key;
          const namespace = (change.type === "updateCartMetafield" ? change.metafield.namespace : change.namespace) ?? "$app";
          const others = appMetafields.value.filter((entry) => !(entry.target.type === "cart" && entry.metafield.key === key && entry.metafield.namespace === namespace));
          appMetafields.value =
            change.type === "updateCartMetafield"
              ? [...others, { target: { type: "cart", id: PREVIEW_CART_ID }, metafield: { key, namespace, value: change.metafield.value, valueType: "string", type: change.metafield.type } }]
              : others;
          return APPLIED;
        },
      });
    },
    applyDiscountCodeChange: (change) =>
      runWrite({
        behaviour: settings.changes.discountCode,
        instruction: { path: "discounts.canUpdateDiscountCodes", isAllowed: instructions.value.discounts.canUpdateDiscountCodes },
        apply() {
          if (change.type === "removeDiscountCode") {
            discountCodes.value = discountCodes.value.filter(({ code }) => code !== change.code);
            recalculate();
            return APPLIED;
          }
          if (!(change.code in settings.discountRules)) return { outcome: "refused", message: `The code ${change.code} is not one of the preview's discount codes. Add it to the scenario's discountRules.` };
          if (!discountCodes.value.some(({ code }) => code === change.code)) discountCodes.value = [...discountCodes.value, { code: change.code }];
          recalculate();
          return APPLIED;
        },
      }),
  };

  const summary: SummarySource = { currencyCode, lines, ...cost, discountAllocations, note };
  return { reads, writes, summary };
}

type SetSignals = { setSignals(signalClass: unknown): void };

/** The `shopify` of a checkout step target. Its writes change the same signals the reads give, so a cart change shows up in `lines` and `cost`. */
export function createCheckoutStandIn(signals: SignalFactory, settings: ExtensionStandInSettings, fetchQuery: ReadMembers["query"], readTarget: () => ExtensionTarget): CheckoutStandIn<CheckoutShopify & SetSignals> {
  const { reads, writes, summary } = createCheckoutModel(signals, settings, fetchQuery, readTarget);
  return { shopify: { ...reads, ...writes, setSignals: (signalClass) => signals.adoptSignalClass(signalClass) }, summary };
}

/** The `shopify` of a thank-you target: it reads the finished order's cart and has no write methods. */
export function createThankYouStandIn(signals: SignalFactory, settings: ExtensionStandInSettings, fetchQuery: ReadMembers["query"], readTarget: () => ExtensionTarget): CheckoutStandIn<ThankYouShopify & SetSignals> {
  const { reads, summary } = createCheckoutModel(signals, settings, fetchQuery, readTarget);
  const { orderConfirmation } = settings;
  if (!orderConfirmation) throw new Error("A thank-you scenario needs an orderConfirmation in its settings.");
  return {
    shopify: { ...reads, orderConfirmation: createSubscribableSignal(signals, orderConfirmation), setSignals: (signalClass) => signals.adoptSignalClass(signalClass) },
    summary,
  };
}
