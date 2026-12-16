import translations from "@/registry/extend-shopify/pos/pos-action-menu-item/locales/en.default.json";

import type { GraphqlFixture } from "../apis/fetch-stand-in";
import type { PosScenario } from "./pos-scenario";

const CUSTOMER_ID = 1001;
// The query never answers, so the loading view stays until the template's own timeout turns it into the failed view.
const HOLD_LOADING_MS = 10 * 60 * 1000;
const SAVE_DELAY_MS = 4000;

const LOAD_QUERY = "LoyaltyTier";
const SAVE_MUTATION = "SetLoyaltyTier";

function customerAnswer(displayName: string, tier: string | null): GraphqlFixture {
  return { data: { customer: { displayName, metafield: tier === null ? null : { value: tier, compareDigest: `preview-digest-${tier}` } } } };
}

const SAVED_ANSWER: GraphqlFixture = { data: { metafieldsSet: { metafields: [{ value: "gold" }], userErrors: [] } } };

// Shopify refuses a change in `userErrors` and answers with HTTP 200.
const REFUSED_ANSWER: GraphqlFixture = {
  data: { metafieldsSet: { metafields: null, userErrors: [{ field: ["metafields", "0", "value"], message: "The metafield value is not valid for this shop." }] } },
};

// The stored tier changed after the screen loaded it, so the save's digest no longer matches.
const CHANGED_ANSWER: GraphqlFixture = {
  data: { metafieldsSet: { metafields: null, userErrors: [{ field: ["metafields", "0"], message: "The resource has been updated since it was loaded.", code: "STALE_OBJECT" }] } },
};

// A request that fails as a whole, as when the app lacks an access scope, comes back in `errors`.
const DENIED_ANSWER: GraphqlFixture = { errors: [{ message: "Access denied for metafieldsSet field. Required access: write_customers access scope." }] };

// A name and a tier value as long as a real shop could hold. The tier is one the template does not know, so nothing is chosen.
const WORST_CASE_NAME = "Alexandria Montgomery-Featherstonehaugh Vandenberghe-Okonkwo the Third";
const WORST_CASE_TIER = "founding-member-lifetime-legacy-tier";

// The longest wording a translator could ship for the menu item and the modal, so the gallery shows how they cut off.
const LONG_TRANSLATIONS = {
  ...translations,
  menu_item_label: "Update the loyalty tier of this customer after their membership review",
  modal_heading: "Update the loyalty tier of this customer",
  choose_heading: "Choose the new loyalty tier for this customer from the tiers below",
  save_button: "Save the new loyalty tier",
};

export const POS_ACTION_MENU_ITEM_SCENARIO: PosScenario = {
  name: "pos-action-menu-item",
  targets: [
    { target: "pos.customer-details.action.menu-item.render", module: "MenuItem" },
    { target: "pos.customer-details.action.render", module: "ActionModal" },
  ],
  base: { connectivity: "Connected", cart: { lineItems: [] }, catalogue: {}, context: { customer: { id: CUSTOMER_ID } }, translations, session: {} },
  graphql: {
    [LOAD_QUERY]: customerAnswer("Jordan Rivera", "silver"),
    [SAVE_MUTATION]: SAVED_ANSWER,
  },
  states: [
    { key: "menu-item", label: "Menu item", overrides: {} },
    { key: "loading", label: "Loading", overrides: { isModalOpen: true, graphql: { [LOAD_QUERY]: { ...customerAnswer("Jordan Rivera", "silver"), delayMs: HOLD_LOADING_MS } } } },
    { key: "ready", label: "Ready", overrides: { isModalOpen: true } },
    { key: "saving", label: "Saving (change tier, tap Save)", overrides: { isModalOpen: true, graphql: { [SAVE_MUTATION]: { ...SAVED_ANSWER, delayMs: SAVE_DELAY_MS } } } },
    { key: "done", label: "Done (change tier, tap Save)", overrides: { isModalOpen: true } },
    { key: "failed", label: "Save refused (change tier, tap Save)", overrides: { isModalOpen: true, graphql: { [SAVE_MUTATION]: REFUSED_ANSWER } } },
    { key: "denied", label: "Save denied (change tier, tap Save)", overrides: { isModalOpen: true, graphql: { [SAVE_MUTATION]: DENIED_ANSWER } } },
    { key: "changed", label: "Tier changed elsewhere (change tier, tap Save)", overrides: { isModalOpen: true, graphql: { [SAVE_MUTATION]: CHANGED_ANSWER } } },
    { key: "load-failed", label: "Load fails", overrides: { isModalOpen: true, fetch: { failureMessage: "The customer service is down" } } },
    { key: "offline", label: "Offline", overrides: { isModalOpen: true, connectivity: "Disconnected" } },
    {
      key: "worst-case",
      label: "Worst case",
      overrides: { isModalOpen: true, translations: LONG_TRANSLATIONS, graphql: { [LOAD_QUERY]: customerAnswer(WORST_CASE_NAME, WORST_CASE_TIER) } },
    },
    { key: "worst-case-menu-item", label: "Worst case menu item", overrides: { translations: LONG_TRANSLATIONS } },
  ],
};
