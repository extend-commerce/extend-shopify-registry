import type { ExtensionScenario } from "./extension-scenario";
import { ALL_INSTRUCTIONS_ALLOWED, createStandInSettings } from "./sample-stand-in-settings";
import translations from "@/registry/extend-shopify/checkout/checkout-metafield-field/locales/en.default.json";

const GIFT_RECEIPT_ON = [
  {
    target: { type: "cart" as const, id: "gid://shopify/Cart/preview" },
    metafield: { namespace: "$app", key: "gift_receipt", value: "true", valueType: "string" as const, type: "boolean" },
  },
];

const DEVELOPER_MESSAGE = "Accelerated checkout does not allow metafield changes";

export const CHECKOUT_METAFIELD_FIELD_SCENARIO: ExtensionScenario = {
  name: "checkout-metafield-field",
  targets: [{ target: "purchase.checkout.block.render", module: "MetafieldField" }],
  base: createStandInSettings({ translations, capabilities: [] }),
  graphql: {},
  appServer: {},
  states: [
    { key: "off", label: "Not chosen", overrides: {} },
    { key: "on", label: "Chosen", overrides: { standIn: { appMetafields: GIFT_RECEIPT_ON } } },
    { key: "slow", label: "Slow save", overrides: { standIn: { changes: { metafield: { delayMs: 2500 } } } } },
    { key: "late", label: "Answers after 10 seconds", overrides: { standIn: { changes: { metafield: { delayMs: 11_000 } } } } },
    { key: "save-fails", label: "Save fails", overrides: { standIn: { changes: { metafield: { failureMessage: DEVELOPER_MESSAGE } } } } },
    {
      key: "not-allowed",
      label: "Instructions say no",
      overrides: { standIn: { instructions: { ...ALL_INSTRUCTIONS_ALLOWED, metafields: { canSetCartMetafields: false, canDeleteCartMetafield: false } } } },
    },
  ],
};
