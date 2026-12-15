import type { ExtensionTarget, OrderStatusApi, StandardApi, SubscribableSignalLike } from "@shopify/ui-extensions/customer-account";

import type { SignalFactory } from "../../_pos/apis/signal";
import { createI18nStandIn, type PreviewI18n } from "../../_pos/apis/translate-stand-in";
import { hasCloseApi, hasOrderIdApi, hasOrderStatusApi } from "./account-api-targets";
import { computeCartCost } from "./cart-model";
import type { ExtensionHostEvents, ExtensionStandInSettings } from "./extension-stand-in-settings";
import { createExtensionMember, createExtensionStorage, createSessionToken } from "./platform-stand-ins";
import { createSubscribableSignal } from "./subscribable-signal";
import type { SummarySource } from "./summary-source";

const PREVIEW_VERSION = "preview";

type AccountReadMembers = Pick<StandardApi, "extension" | "authenticatedAccount" | "version" | "storage" | "sessionToken" | "settings" | "toast" | "query"> & { i18n: PreviewI18n };

type OrderMembers = Pick<OrderStatusApi<"customer-account.order-status.block.render">, "order" | "lines" | "cost" | "shop">;

/** The `shopify` of a customer account target. `order`, `orderId`, `close` and the rest of the order members follow the package types per target. */
export type AccountShopify = AccountReadMembers & Pick<StandardApi, "localization"> & Partial<OrderMembers> & { orderId?: string; close?: () => void; setSignals(signalClass: unknown): void };

export interface AccountStandIn {
  shopify: AccountShopify;
  summary: SummarySource;
}

function describeWrongTarget(member: string, target: string, where: string): Error {
  return new Error(`shopify.${member} is not on ${target}. The package types give it to ${where}.`);
}

function requireAccountValue<T>(value: T | undefined, description: string): T {
  if (value === undefined) throw new Error(`The scenario's account settings need ${description}.`);
  return value;
}

/**
 * The `shopify` of a customer account preview. Order members throw on a target the package types do not give
 * them to, as the extension would fail on a store, and the order is plain data from the scenario.
 */
export function createAccountStandIn(
  signals: SignalFactory,
  settings: ExtensionStandInSettings,
  fetchQuery: AccountReadMembers["query"],
  hostEvents: ExtensionHostEvents,
  readTarget: () => ExtensionTarget,
): AccountStandIn {
  const { account, localization } = settings;
  const sig = <T>(initial: T): SubscribableSignalLike<T> => createSubscribableSignal(signals, initial);
  const lines = sig(settings.lines);
  const initialCost = computeCartCost({ lines: settings.lines, currencyCode: localization.currencyCode, shippingAmount: settings.shippingAmount, taxAmount: settings.taxAmount, discountTotal: 0 });
  const cost = {
    subtotalAmount: sig(initialCost.subtotalAmount),
    totalShippingAmount: sig(initialCost.totalShippingAmount),
    totalTaxAmount: sig(initialCost.totalTaxAmount),
    totalAmount: sig(initialCost.totalAmount),
  };
  const order = sig(account.order);
  const accountLocalization = {
    language: sig({ isoCode: localization.language }),
    extensionLanguage: sig({ isoCode: localization.language }),
    country: sig({ isoCode: localization.country }),
  };
  const orderLocalization = { ...accountLocalization, currency: sig({ isoCode: localization.currencyCode }), timezone: sig(localization.timezone), market: sig(localization.market) };

  function readOrderMember<T>(member: string, read: () => T): T {
    const target = readTarget();
    if (!hasOrderStatusApi(target)) throw describeWrongTarget(member, target, "the order status targets and customer-account.order.page.render");
    return read();
  }

  const shopify: AccountShopify = {
    extension: createExtensionMember(signals, settings.capabilities, readTarget),
    authenticatedAccount: {
      customer: sig(account.customerId === undefined ? undefined : { id: account.customerId }),
      purchasingCompany: sig(account.purchasingCompany ? { company: { id: account.purchasingCompany.companyId }, location: account.purchasingCompany.locationId === undefined ? undefined : { id: account.purchasingCompany.locationId } } : undefined),
    },
    version: PREVIEW_VERSION,
    storage: createExtensionStorage(),
    sessionToken: createSessionToken(),
    settings: sig(settings.settings),
    toast: {
      show: async (content) => {
        const hide = hostEvents.showToast(content);
        return { hide };
      },
    },
    query: fetchQuery,
    i18n: createI18nStandIn(settings.translations),
    get localization() {
      return hasOrderStatusApi(readTarget()) ? orderLocalization : accountLocalization;
    },
    get order() {
      return readOrderMember("order", () => order);
    },
    get lines() {
      return readOrderMember("lines", () => lines);
    },
    get cost() {
      return readOrderMember("cost", () => cost);
    },
    get shop() {
      return readOrderMember("shop", () => settings.shop);
    },
    get orderId() {
      const target = readTarget();
      if (!hasOrderIdApi(target)) throw describeWrongTarget("orderId", target, "the order action targets");
      return requireAccountValue(account.orderId, "an orderId");
    },
    get close() {
      const target = readTarget();
      if (!hasCloseApi(target)) throw describeWrongTarget("close", target, "customer-account.order.action.render");
      return () => hostEvents.closeModal();
    },
    setSignals: (signalClass) => signals.adoptSignalClass(signalClass),
  };

  const summary: SummarySource = { currencyCode: localization.currencyCode, lines, ...cost, discountAllocations: sig([]), note: sig(settings.note) };
  return { shopify, summary };
}
