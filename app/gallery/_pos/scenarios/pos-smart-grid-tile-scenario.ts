import type { LineItem } from "@shopify/ui-extensions/point-of-sale";

import translations from "@/registry/extend-shopify/pos/pos-smart-grid-tile/locales/en.default.json";

import type { PosScenario } from "./pos-scenario";

const WORST_CASE_LINE_COUNT = 120;
const WORST_CASE_LINE_PRICE = 8999.99;
const LINE_DISCOUNT_PERCENT = 5;

const LINE_ITEM_BASE = { discounts: [], taxable: false, taxLines: [], properties: {}, isGiftCard: false };

function createLine(uuid: string, title: string, price: number, overrides: Partial<LineItem> = {}): LineItem {
  return { ...LINE_ITEM_BASE, uuid, title, price, quantity: 1, ...overrides };
}

const READY_LINES = [createLine("line-1", "Canvas tote", 60), createLine("line-2", "Enamel mug", 60)];

// Two lines carry a discount of their own. The cart discount covers them too, so the tile counts all six.
const MIXED_LINES = [
  createLine("line-1", "Canvas tote", 24),
  createLine("line-2", "Enamel mug", 24),
  createLine("line-3", "Linen apron", 24, { discounts: [{ amount: LINE_DISCOUNT_PERCENT, type: "Percentage" }] }),
  createLine("line-4", "Ceramic bowl", 24),
  createLine("line-5", "Wool throw", 24, { discounts: [{ amount: LINE_DISCOUNT_PERCENT, type: "Percentage" }] }),
  createLine("line-6", "Beeswax candle", 24),
];

const WORST_CASE_LINES = Array.from({ length: WORST_CASE_LINE_COUNT }, (_, index) =>
  createLine(`line-${index + 1}`, `Display cabinet ${index + 1}`, WORST_CASE_LINE_PRICE),
);

// The longest wording a translator could ship for the tile and the modal, so the gallery shows how they cut off.
const LONG_TRANSLATIONS = {
  ...translations,
  tile_heading: "Apply the loyalty discount for returning customers with a membership",
  tile_subheading_ready: "The cart subtotal is {{subtotal}} before tax, shipping and any other discount",
  modal_heading: "Loyalty discount for returning customers with a membership",
  apply_button: "Apply the {{percent}}% loyalty discount to the whole cart",
};

const APPLIED_DISCOUNT = { amount: 12, discountDescription: translations.discount_title, type: "Percentage" };

export const POS_SMART_GRID_TILE_SCENARIO: PosScenario = {
  name: "pos-smart-grid-tile",
  targets: [
    { target: "pos.home.tile.render", module: "Tile" },
    { target: "pos.home.modal.render", module: "Modal" },
  ],
  base: { connectivity: "Connected", cart: { lineItems: READY_LINES }, catalogue: {}, context: {}, translations, session: {} },
  graphql: {},
  states: [
    { key: "ready", label: "Ready", overrides: {} },
    { key: "disabled", label: "Disabled with reason", overrides: { cart: { lineItems: [createLine("line-1", "Enamel mug", 30)] } } },
    { key: "item-count", label: "With item count", overrides: { cart: { lineItems: MIXED_LINES } } },
    { key: "modal-open", label: "Modal open", overrides: { isModalOpen: true } },
    { key: "applying", label: "Applying", overrides: { isModalOpen: true, cartCalls: { delayMs: 4000 } } },
    { key: "applied", label: "Applied", overrides: { isModalOpen: true, cart: { lineItems: READY_LINES, cartDiscounts: [APPLIED_DISCOUNT] } } },
    { key: "failed", label: "Apply fails", overrides: { isModalOpen: true, cartCalls: { failureMessage: "The cart is locked" } } },
    { key: "worst-case", label: "Worst case", overrides: { cart: { lineItems: WORST_CASE_LINES }, translations: LONG_TRANSLATIONS } },
  ],
};
