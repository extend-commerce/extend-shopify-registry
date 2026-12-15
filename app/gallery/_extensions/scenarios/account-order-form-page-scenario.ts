import translations from "@/registry/extend-shopify/customer-account/account-order-form-page/locales/en.default.json";

import { createCartLine } from "../apis/cart-model";
import type { ExtensionStandInSettings } from "../apis/extension-stand-in-settings";
import type { ExtensionScenario } from "./extension-scenario";
import { SAMPLE_CATALOGUE, createStandInSettings } from "./sample-stand-in-settings";

const RETURNS_ROUTE = "POST https://app.example.com/returns";
const PAST_TIMEOUT_MS = 11_000;
const ORDER = { id: "gid://shopify/Order/5001", name: "#1042", processedAt: "2026-12-01T10:00:00Z" };
const LONG_TITLE = "Hand-dyed indigo linen tablecloth with hemstitched border, extra long, seats ten to twelve";
const MANY_LINE_COUNT = 14;

function requireVariant(id: number): (typeof SAMPLE_CATALOGUE)[string] {
  const variant = SAMPLE_CATALOGUE[`gid://shopify/ProductVariant/${id}`];
  if (!variant) throw new Error(`The sample catalogue has no variant ${id}.`);
  return variant;
}

// Quantities differ on purpose: the quantity select shows only for a line of two or more.
const ORDER_LINES = [
  createCartLine("gid://shopify/LineItem/1", requireVariant(1001), 1, [], "USD"),
  createCartLine("gid://shopify/LineItem/2", requireVariant(1002), 3, [], "USD"),
  createCartLine("gid://shopify/LineItem/3", requireVariant(1003), 1, [], "USD"),
  createCartLine("gid://shopify/LineItem/4", requireVariant(1004), 2, [], "USD"),
];

function createManyLines(): ExtensionStandInSettings["lines"] {
  const variants = Object.values(SAMPLE_CATALOGUE);
  return Array.from({ length: MANY_LINE_COUNT }, (_unused, index) => {
    const variant = variants[index % variants.length];
    if (!variant) throw new Error("The sample catalogue is empty.");
    const titled = index === 0 ? { ...variant, merchandise: { ...variant.merchandise, title: LONG_TITLE } } : variant;
    return createCartLine(`gid://shopify/LineItem/many-${index}`, titled, (index % 3) + 1, [], "USD");
  });
}

export const ACCOUNT_ORDER_FORM_PAGE_SCENARIO: ExtensionScenario = {
  name: "account-order-form-page",
  targets: [{ target: "customer-account.order.page.render", module: "ReturnRequestPage" }],
  base: createStandInSettings({
    kind: "customer-account",
    translations,
    capabilities: ["network_access"],
    lines: ORDER_LINES,
    account: { order: ORDER, orderId: ORDER.id, customerId: "gid://shopify/Customer/77" },
  }),
  graphql: {},
  appServer: { [RETURNS_ROUTE]: { body: { reference: "R-1042-1" } } },
  states: [
    { key: "ready", label: "Form", overrides: {} },
    { key: "loading", label: "Order not ready", overrides: { standIn: { account: { orderId: ORDER.id, customerId: "gid://shopify/Customer/77" } } } },
    { key: "send-fails", label: "Send fails", overrides: { appServer: { [RETURNS_ROUTE]: { status: 500, body: { message: "Busy" } } } } },
    { key: "offline", label: "Offline", overrides: { appServer: { [RETURNS_ROUTE]: { rejectWith: "Failed to fetch" } } } },
    { key: "send-slow", label: "Send answers after 10 seconds", overrides: { appServer: { [RETURNS_ROUTE]: { delayMs: PAST_TIMEOUT_MS, body: { reference: "R-1042-1" } } } } },
    { key: "cancelled", label: "Cancelled order", overrides: { standIn: { account: { order: { ...ORDER, cancelledAt: "2026-12-02T09:30:00Z" }, orderId: ORDER.id, customerId: "gid://shopify/Customer/77" } } } },
    { key: "no-items", label: "No items", overrides: { standIn: { lines: [] } } },
    { key: "worst-case", label: "Worst case", overrides: { standIn: { lines: createManyLines() } } },
  ],
};
