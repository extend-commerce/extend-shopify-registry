import type { ExtensionStandInSettings } from "../apis/extension-stand-in-settings";
import { createStandInSettings } from "./sample-stand-in-settings";

/** The order and the customer the customer account template scenarios start from. */
export const SAMPLE_ACCOUNT_ORDER = { id: "gid://shopify/Order/5001", name: "#1042", processedAt: "2026-12-01T10:00:00Z" };
export const SAMPLE_ACCOUNT_CUSTOMER_ID = "gid://shopify/Customer/77";

/** The longest order name a wholesale shop could print, which the worst-case states use. */
export const LONG_ORDER_NAME = "#WHOLESALE-2026-12-001042-REPLACEMENT";

/** Settings of a customer account target that has the order. A scenario replaces what it cares about. */
export function createAccountOrderSettings(overrides: Partial<ExtensionStandInSettings> = {}): ExtensionStandInSettings {
  return createStandInSettings({
    kind: "customer-account",
    capabilities: ["network_access"],
    account: { order: SAMPLE_ACCOUNT_ORDER, orderId: SAMPLE_ACCOUNT_ORDER.id, customerId: SAMPLE_ACCOUNT_CUSTOMER_ID },
    ...overrides,
  });
}
