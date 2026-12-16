import type { PosScenario } from "@/app/gallery/_pos/scenarios/pos-scenario";

import translations from "./locales/en.default.json";

/** The name the preview route and the build script know the throwaway extension by. It is a test fixture and not a template. */
export const POS_FIXTURE_NAME = "pos-runtime-fixture";

const LINE_ITEM_BASE = { discounts: [], taxable: false, taxLines: [], properties: {}, isGiftCard: false };

export const POS_FIXTURE_SCENARIO: PosScenario = {
  name: POS_FIXTURE_NAME,
  targets: [
    { target: "pos.home.tile.render", module: "Tile" },
    { target: "pos.home.modal.render", module: "Modal" },
  ],
  base: {
    connectivity: "Connected",
    cart: {
      lineItems: [
        { ...LINE_ITEM_BASE, uuid: "line-1", title: "Canvas tote", price: 24, quantity: 1 },
        { ...LINE_ITEM_BASE, uuid: "line-2", title: "Enamel mug", price: 12, quantity: 2 },
      ],
    },
    catalogue: {},
    context: {},
    translations,
    session: {},
  },
  graphql: {
    LoyaltyPoints: { data: { customer: { displayName: "Alex Example", loyaltyPoints: 1280, tier: "Silver" } } },
  },
  states: [
    { key: "ready", label: "Ready", overrides: {} },
    { key: "empty-cart", label: "Empty cart", overrides: { cart: { lineItems: [] } } },
    { key: "slow", label: "Slow lookup", overrides: { fetch: { delayMs: 1500 } } },
    { key: "failed", label: "Lookup fails", overrides: { fetch: { failureMessage: "The points service is down" } } },
    { key: "offline", label: "Offline", overrides: { connectivity: "Disconnected" } },
  ],
};
