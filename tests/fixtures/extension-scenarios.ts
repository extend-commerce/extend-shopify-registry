import type { ExtensionScenario } from "@/app/gallery/_extensions/scenarios/extension-scenario";

import { createCartLine } from "@/app/gallery/_extensions/apis/cart-model";
import type { ExtensionStandInSettings } from "@/app/gallery/_extensions/apis/extension-stand-in-settings";
import { ALL_INSTRUCTIONS_ALLOWED, SAMPLE_CATALOGUE, createStandInSettings } from "@/app/gallery/_extensions/scenarios/sample-stand-in-settings";
import accountPageTranslations from "./account-page-extension/locales/en.default.json";
import checkoutTranslations from "./checkout-extension/locales/en.default.json";
import orderActionTranslations from "./order-action-extension/locales/en.default.json";
import orderPageTranslations from "./order-page-extension/locales/en.default.json";
import orderStatusTranslations from "./order-status-extension/locales/en.default.json";
import profileTranslations from "./profile-extension/locales/en.default.json";
import thankYouTranslations from "./thank-you-extension/locales/en.default.json";

/** The throwaway extensions the runtime tests run through every host. They are test fixtures and not templates, so they never ship to the live site. */

const ORDER = { id: "gid://shopify/Order/5001", name: "#1042", processedAt: "2026-12-01T10:00:00Z" };
const ORDER_ID = ORDER.id;
const ACCOUNT_API = "shopify://customer-account/api/2026-10/graphql.json";
const ORDER_SHIPMENT_QUERY = "OrderShipment";
const ONE_ITEM_LONG_TITLE = "Hand-dyed indigo linen tablecloth with hemstitched border, extra long, seats ten to twelve";

function createAccountSettings(overrides: Partial<ExtensionStandInSettings>): ExtensionStandInSettings {
  return createStandInSettings({ kind: "customer-account", capabilities: ["network_access"], account: { order: ORDER, orderId: ORDER_ID, customerId: "gid://shopify/Customer/77" }, ...overrides });
}

function createManyLines(count: number): ExtensionStandInSettings["lines"] {
  const variants = Object.values(SAMPLE_CATALOGUE);
  return Array.from({ length: count }, (_unused, index) => {
    const variant = variants[index % variants.length];
    if (!variant) throw new Error("The sample catalogue is empty.");
    const titled = index === 0 ? { ...variant, merchandise: { ...variant.merchandise, title: ONE_ITEM_LONG_TITLE } } : variant;
    return createCartLine(`gid://shopify/CartLine/many-${index}`, titled, (index % 3) + 1, [], "USD");
  });
}

export const CHECKOUT_FIXTURE_SCENARIO: ExtensionScenario = {
  name: "checkout-runtime-fixture",
  targets: [{ target: "purchase.checkout.block.render", module: "Block" }],
  base: createStandInSettings({ translations: checkoutTranslations }),
  graphql: {},
  appServer: {},
  states: [
    { key: "ready", label: "Ready", overrides: {} },
    { key: "add-fails", label: "Add fails", overrides: { standIn: { changes: { cartLines: { failureMessage: "Inventory check failed" } } } } },
    { key: "not-allowed", label: "Instructions say no", overrides: { standIn: { instructions: { ...ALL_INSTRUCTIONS_ALLOWED, lines: { canAddCartLine: false, canRemoveCartLine: false, canUpdateCartLine: false }, notes: { canUpdateNote: false } } } } },
    { key: "slow", label: "Slow answer", overrides: { standIn: { changes: { cartLines: { delayMs: 1200 }, note: { delayMs: 1200 } } } } },
    { key: "late", label: "Answers after 10 seconds", overrides: { standIn: { changes: { cartLines: { delayMs: 11_000 }, note: { delayMs: 11_000 } } } } },
  ],
};

export const THANK_YOU_FIXTURE_SCENARIO: ExtensionScenario = {
  name: "thank-you-runtime-fixture",
  targets: [{ target: "purchase.thank-you.block.render", module: "Survey" }],
  base: createStandInSettings({ kind: "thank-you", capabilities: ["network_access"], translations: thankYouTranslations, orderConfirmation: { order: { id: ORDER_ID }, number: "1042", isFirstOrder: true }, instructions: { ...ALL_INSTRUCTIONS_ALLOWED, lines: { canAddCartLine: false, canRemoveCartLine: false, canUpdateCartLine: false }, notes: { canUpdateNote: false } } }),
  graphql: {},
  appServer: { "POST https://app.example.com/survey": { body: { saved: true } } },
  states: [
    { key: "ready", label: "Ready", overrides: {} },
    { key: "server-error", label: "Server error", overrides: { appServer: { "POST https://app.example.com/survey": { status: 503, body: { message: "Busy" } } } } },
    { key: "offline", label: "Offline", overrides: { fetch: { isOffline: true } } },
  ],
};

export const ORDER_STATUS_FIXTURE_SCENARIO: ExtensionScenario = {
  name: "order-status-runtime-fixture",
  targets: [{ target: "customer-account.order-status.block.render", module: "Status" }],
  base: createAccountSettings({ translations: orderStatusTranslations }),
  graphql: { [ORDER_SHIPMENT_QUERY]: { data: { order: { fulfillments: [{ latestShipmentStatus: "Out for delivery" }] } } } },
  appServer: {},
  states: [
    { key: "ready", label: "Ready", overrides: {} },
    { key: "nothing-to-say", label: "No shipment", overrides: { graphql: { [ORDER_SHIPMENT_QUERY]: { data: { order: { fulfillments: [] } } } } } },
    { key: "failed", label: "Lookup fails", overrides: { graphql: { [ORDER_SHIPMENT_QUERY]: { errors: [{ message: "Throttled" }] } }, fetch: { failureMessage: "The Customer Account API is down" } } },
    { key: "slow", label: "Slow lookup", overrides: { fetch: { delayMs: 1500 } } },
    { key: "long-heading", label: "Long order name", overrides: { standIn: { account: { order: { ...ORDER, name: "#WHOLESALE-2026-12-001042-REPLACEMENT" }, orderId: ORDER_ID } } } },
  ],
};

export const ORDER_ACTION_FIXTURE_SCENARIO: ExtensionScenario = {
  name: "order-action-runtime-fixture",
  targets: [
    { target: "customer-account.order.action.menu-item.render", module: "MenuItem" },
    { target: "customer-account.order.action.render", module: "ActionModal" },
  ],
  base: createAccountSettings({ translations: orderActionTranslations }),
  graphql: {},
  appServer: { "POST https://app.example.com/problems": { body: { id: "report-1" } } },
  states: [
    { key: "ready", label: "Button", overrides: {} },
    { key: "open", label: "Modal open", overrides: { isModalOpen: true } },
    { key: "send-fails", label: "Send fails", overrides: { isModalOpen: true, appServer: { "POST https://app.example.com/problems": { status: 500, body: { message: "Busy" } } } } },
    { key: "long-heading", label: "Long heading", overrides: { isModalOpen: true, standIn: { translations: { ...orderActionTranslations, heading: "Report a problem with the replacement delivery of your wholesale order placed in December" } } } },
  ],
};

export const PROFILE_FIXTURE_SCENARIO: ExtensionScenario = {
  name: "profile-runtime-fixture",
  targets: [{ target: "customer-account.profile.block.render", module: "ProfileBlock" }],
  base: createAccountSettings({ translations: profileTranslations, account: { customerId: "gid://shopify/Customer/77" } }),
  graphql: {},
  appServer: {},
  states: [
    { key: "ready", label: "Ready", overrides: {} },
    { key: "long-heading", label: "Long heading", overrides: { standIn: { translations: { ...profileTranslations, heading: "Your saved wishlist and the reminders we send when something comes back in stock" } } } },
  ],
};

export const ACCOUNT_PAGE_FIXTURE_SCENARIO: ExtensionScenario = {
  name: "account-page-runtime-fixture",
  targets: [{ target: "customer-account.page.render", module: "Page" }],
  base: createAccountSettings({ translations: accountPageTranslations, account: { customerId: "gid://shopify/Customer/77" } }),
  graphql: {},
  appServer: { "GET https://app.example.com/wishlist": { body: { items: [{ id: "1", title: "Canvas tote, natural" }, { id: "2", title: "Enamel camp mug, speckled blue" }, { id: "3", title: ONE_ITEM_LONG_TITLE }] } } },
  states: [
    { key: "ready", label: "List", overrides: {} },
    { key: "empty", label: "Empty", overrides: { appServer: { "GET https://app.example.com/wishlist": { body: { items: [] } } } } },
    { key: "failed", label: "Load fails", overrides: { appServer: { "GET https://app.example.com/wishlist": { rejectWith: "Failed to fetch" } } } },
    { key: "slow", label: "Slow load", overrides: { fetch: { delayMs: 1500 } } },
  ],
};

export const ORDER_PAGE_FIXTURE_SCENARIO: ExtensionScenario = {
  name: "order-page-runtime-fixture",
  targets: [{ target: "customer-account.order.page.render", module: "OrderPage" }],
  base: createAccountSettings({ translations: orderPageTranslations }),
  graphql: {},
  appServer: {},
  states: [
    { key: "ready", label: "Ready", overrides: {} },
    { key: "loading", label: "Order not ready", overrides: { standIn: { account: { orderId: ORDER_ID, customerId: "gid://shopify/Customer/77" } } } },
    { key: "many-lines", label: "Many lines", overrides: { standIn: { lines: createManyLines(14) } } },
  ],
};

export const EXTENSION_FIXTURE_SCENARIOS: readonly ExtensionScenario[] = [
  CHECKOUT_FIXTURE_SCENARIO,
  THANK_YOU_FIXTURE_SCENARIO,
  ORDER_STATUS_FIXTURE_SCENARIO,
  ORDER_ACTION_FIXTURE_SCENARIO,
  PROFILE_FIXTURE_SCENARIO,
  ACCOUNT_PAGE_FIXTURE_SCENARIO,
  ORDER_PAGE_FIXTURE_SCENARIO,
];
