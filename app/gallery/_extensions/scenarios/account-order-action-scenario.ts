import translations from "@/registry/extend-shopify/customer-account/account-order-action/locales/en.default.json";

import { createAccountOrderSettings, LONG_ORDER_NAME } from "./account-order-sample";
import type { ExtensionScenario } from "./extension-scenario";

const INVOICE_ROUTE = "POST https://app.example.com/invoice-requests";
const NEVER_ANSWERS_MS = 600_000;
const ORDER_NAME_QUERY = "InvoiceOrder";

function createOrderAnswer(name: string, amount: string) {
  return { data: { order: { name, processedAt: "2026-12-01T10:00:00Z", totalPrice: { amount, currencyCode: "USD" } } } };
}

export const ACCOUNT_ORDER_ACTION_SCENARIO: ExtensionScenario = {
  name: "account-order-action",
  targets: [
    { target: "customer-account.order.action.menu-item.render", module: "MenuItem" },
    { target: "customer-account.order.action.render", module: "ActionModal" },
  ],
  base: createAccountOrderSettings({ translations }),
  graphql: { [ORDER_NAME_QUERY]: createOrderAnswer("#1042", "116.00") },
  appServer: { [INVOICE_ROUTE]: { body: { id: "invoice-request-1" } } },
  states: [
    { key: "button", label: "Menu button", overrides: {} },
    { key: "open", label: "Modal", overrides: { isModalOpen: true } },
    { key: "loading", label: "Loading order", overrides: { isModalOpen: true, graphql: { [ORDER_NAME_QUERY]: { delayMs: NEVER_ANSWERS_MS, data: {} } } } },
    { key: "no-summary", label: "Order did not load", overrides: { isModalOpen: true, graphql: { [ORDER_NAME_QUERY]: { errors: [{ message: "Throttled" }] } } } },
    { key: "send-fails", label: "Send fails", overrides: { isModalOpen: true, appServer: { [INVOICE_ROUTE]: { status: 500, body: { message: "Busy" } } } } },
    { key: "offline", label: "No connection", overrides: { isModalOpen: true, appServer: { [INVOICE_ROUTE]: { rejectWith: "Failed to fetch" } } } },
    { key: "no-answer", label: "No answer", overrides: { isModalOpen: true, appServer: { [INVOICE_ROUTE]: { delayMs: NEVER_ANSWERS_MS, body: {} } } } },
    { key: "worst-case", label: "Worst case", overrides: { isModalOpen: true, graphql: { [ORDER_NAME_QUERY]: createOrderAnswer(LONG_ORDER_NAME, "48212600.00") } } },
  ],
};
