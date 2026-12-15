import type { ExtensionScenario, ExtensionScenarioState } from "./extension-scenario";
import { createStandInSettings } from "./sample-stand-in-settings";
import translations from "@/registry/extend-shopify/checkout/checkout-banner/locales/en.default.json";

const LONG_TOKEN = "https://harbour-and-hand.example/pages/shipping-and-returns-policy-for-wholesale-and-international-orders";

function settingsState(key: string, label: string, settings: Record<string, string | boolean>): ExtensionScenarioState {
  return { key, label, overrides: { standIn: { settings } } };
}

const INFO_SETTINGS = {
  title: "Free shipping on orders over $75",
  message: "Orders placed before 2 pm Eastern ship the same day.\nWe email a tracking number when your order leaves the warehouse.",
  tone: "info",
  is_dismissible: true,
};

/** The banner reads the merchant's settings and nothing else, so each state is a different set of settings. */
export const CHECKOUT_BANNER_SCENARIO: ExtensionScenario = {
  name: "checkout-banner",
  targets: [{ target: "purchase.checkout.block.render", module: "Banner" }],
  base: createStandInSettings({ translations, capabilities: [], settings: INFO_SETTINGS }),
  graphql: {},
  appServer: {},
  states: [
    settingsState("info", "Info", INFO_SETTINGS),
    settingsState("success", "Success", {
      title: "Your member discount is applied",
      message: "Members get free returns on this order for 60 days.",
      tone: "success",
      is_dismissible: true,
    }),
    settingsState("warning", "Warning", {
      title: "Holiday orders may arrive late",
      message: "Orders placed after December 18 are likely to arrive after December 25. Choose express shipping to get your order sooner.",
      tone: "warning",
      is_dismissible: true,
    }),
    settingsState("critical", "Critical", {
      title: "Payments are slower than usual",
      message: "Our payment provider is doing maintenance until 6 pm Eastern. Your order will go through, but the confirmation email can take up to an hour.",
      tone: "critical",
      is_dismissible: true,
    }),
    settingsState("long", "Longest text", {
      title: "Orders to Alaska, Hawaii and Puerto Rico ship by air and take two to four extra days",
      message: `Heavy items such as the cast iron cookware, the oak serving boards and the stoneware sets ship by ground only, and those orders can take up to three weeks to arrive. Read our full policy at ${LONG_TOKEN} before you pay. Wholesale orders over 40 items are packed on pallets and need a loading dock or a liftgate at the delivery address, so call us before you place one.`,
      tone: "warning",
      is_dismissible: true,
    }),
    settingsState("empty", "Nothing set", {}),
  ],
};
