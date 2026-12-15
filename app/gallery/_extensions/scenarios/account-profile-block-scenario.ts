import translations from "@/registry/extend-shopify/customer-account/account-profile-block/locales/en.default.json";

import { createAccountOrderSettings, SAMPLE_ACCOUNT_CUSTOMER_ID } from "./account-order-sample";
import type { ExtensionScenario } from "./extension-scenario";

export const ACCOUNT_PROFILE_BLOCK_SCENARIO: ExtensionScenario = {
  name: "account-profile-block",
  targets: [{ target: "customer-account.profile.block.render", module: "ProfileBlock" }],
  base: createAccountOrderSettings({ translations, capabilities: [], account: { customerId: SAMPLE_ACCOUNT_CUSTOMER_ID } }),
  graphql: {},
  appServer: {},
  states: [
    { key: "ready", label: "Block", overrides: {} },
    {
      key: "worst-case",
      label: "Worst case",
      overrides: {
        standIn: {
          translations: {
            ...translations,
            heading: "Your saved wishlist and the reminders we send when something comes back in stock",
            body: "Keep the things you want to come back to, share the list with friends and family, and get a message the day a sold-out favorite is back on the shelf.",
            open: "Open your wishlist and your saved reminders",
          },
        },
      },
    },
  ],
};
