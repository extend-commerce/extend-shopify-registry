import translations from "@/registry/extend-shopify/customer-account/account-order-status-block/locales/en.default.json";

import { createAccountOrderSettings, LONG_ORDER_NAME, SAMPLE_ACCOUNT_ORDER } from "./account-order-sample";
import type { ExtensionScenario } from "./extension-scenario";

const LOYALTY_ROUTE = "POST https://app.example.com/order-loyalty";
const NEVER_ANSWERS_MS = 600_000;
const LONG_TIER = "Platinum Plus Founding Circle Member with lifetime benefits";

export const ACCOUNT_ORDER_STATUS_BLOCK_SCENARIO: ExtensionScenario = {
  name: "account-order-status-block",
  targets: [{ target: "customer-account.order-status.block.render", module: "OrderStatusBlock" }],
  base: createAccountOrderSettings({ translations, capabilities: ["network_access"] }),
  graphql: {},
  appServer: { [LOYALTY_ROUTE]: { body: { pointsEarned: 240, balance: 1860, tier: "Gold" } } },
  states: [
    { key: "earned", label: "Points earned", overrides: {} },
    { key: "one-point", label: "One point, no tier", overrides: { appServer: { [LOYALTY_ROUTE]: { body: { pointsEarned: 1, balance: 1, tier: null } } } } },
    { key: "loading", label: "Loading", overrides: { appServer: { [LOYALTY_ROUTE]: { delayMs: NEVER_ANSWERS_MS, body: {} } } } },
    { key: "empty", label: "Nothing earned", overrides: { appServer: { [LOYALTY_ROUTE]: { body: { pointsEarned: 0, balance: 1860, tier: "Gold" } } } } },
    { key: "error", label: "Server error", overrides: { appServer: { [LOYALTY_ROUTE]: { status: 503, body: { message: "Busy" } } } } },
    { key: "offline", label: "No connection", overrides: { appServer: { [LOYALTY_ROUTE]: { rejectWith: "Failed to fetch" } } } },
    {
      key: "worst-case",
      label: "Worst case",
      overrides: {
        standIn: { account: { order: { ...SAMPLE_ACCOUNT_ORDER, name: LONG_ORDER_NAME }, orderId: SAMPLE_ACCOUNT_ORDER.id, customerId: "gid://shopify/Customer/77" } },
        appServer: { [LOYALTY_ROUTE]: { body: { pointsEarned: 1_250_000, balance: 48_212_600, tier: LONG_TIER } } },
      },
    },
  ],
};
