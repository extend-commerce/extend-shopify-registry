import translations from "@/registry/extend-shopify/pos/pos-list-select/locales/en.default.json";

import type { GraphqlFixture } from "../apis/fetch-stand-in";
import { describeInventedProduct, type ListSelectServerOptions } from "./pos-list-select-server";
import type { PosScenario, PosScenarioState } from "./pos-scenario";

const SECOND_SCREEN_URL = "selected-product";
// The query never answers, so the loading view stays until the template's own timeout turns it into the failed view.
const HOLD_LOADING_MS = 10 * 60 * 1000;
const ADD_DELAY_MS = 4000;
const WORST_CASE_PRODUCT_COUNT = 1000;

// The numbers of the invented products the second-screen states open: four variants, one variant and 120 variants.
const FEW_VARIANTS_NUMBER = 1;
const ONE_VARIANT_NUMBER = 5;
const MANY_VARIANTS_NUMBER = 11;

const NO_PRODUCTS_PAGE: GraphqlFixture = { data: { products: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } } } };
const VARIANTS_DENIED: GraphqlFixture = { errors: [{ message: "Access denied for product field. Required access: read_products access scope." }] };

// The longest wording a translator could ship, so the gallery shows how headings, buttons and the empty views cut off.
const LONG_TRANSLATIONS = {
  ...translations,
  modal_heading: "Find a product to add to the cart for this customer",
  search_placeholder: "Search every product in the catalogue by its name",
  add_button: "Add this variant to the cart",
  choose_variant_heading: "Choose the variant of this product to add to the cart",
};

function openProduct(number: number, server: ListSelectServerOptions = {}): PosScenarioState["overrides"] {
  return { server, openScreen: { url: SECOND_SCREEN_URL, state: describeInventedProduct(number, server) } };
}

export const POS_LIST_SELECT_SCENARIO: PosScenario = {
  name: "pos-list-select",
  targets: [{ target: "pos.home.modal.render", module: "ListModal" }],
  base: { connectivity: "Connected", cart: { lineItems: [] }, catalogue: {}, context: {}, translations, session: {} },
  graphql: {},
  server: { name: "pos-list-select", options: {} },
  states: [
    { key: "data", label: "Products", overrides: {} },
    { key: "loading", label: "Loading", overrides: { graphql: { FindProducts: { ...NO_PRODUCTS_PAGE, delayMs: HOLD_LOADING_MS } } } },
    { key: "loading-more", label: "Loading more (scroll to the end)", overrides: { server: { isLoadMoreHeld: true } } },
    { key: "load-more-failed", label: "Loading more fails (scroll to the end)", overrides: { server: { failedLoadMoreCount: 1 } } },
    { key: "empty", label: "No products yet", overrides: { server: { productCount: 0 } } },
    { key: "no-matches", label: "No matches (type zzz)", overrides: {} },
    { key: "error", label: "Load fails", overrides: { fetch: { failureMessage: "The product service is down" } } },
    { key: "offline", label: "Offline", overrides: { connectivity: "Disconnected" } },
    { key: "second-screen", label: "Second screen, a few variants", overrides: openProduct(FEW_VARIANTS_NUMBER) },
    { key: "second-screen-single", label: "Second screen, one variant", overrides: openProduct(ONE_VARIANT_NUMBER) },
    { key: "second-screen-many", label: "Second screen, 120 variants", overrides: openProduct(MANY_VARIANTS_NUMBER) },
    {
      key: "second-screen-loading",
      label: "Second screen, loading variants",
      overrides: { ...openProduct(FEW_VARIANTS_NUMBER), graphql: { ProductVariants: { data: { product: null }, delayMs: HOLD_LOADING_MS } } },
    },
    { key: "second-screen-error", label: "Second screen, variants fail", overrides: { ...openProduct(FEW_VARIANTS_NUMBER), graphql: { ProductVariants: VARIANTS_DENIED } } },
    { key: "second-screen-offline", label: "Second screen, offline", overrides: { ...openProduct(FEW_VARIANTS_NUMBER), connectivity: "Disconnected" } },
    { key: "adding", label: "Adding (choose a variant, tap Add)", overrides: { ...openProduct(FEW_VARIANTS_NUMBER), cartCalls: { delayMs: ADD_DELAY_MS } } },
    {
      key: "add-failed",
      label: "Adding fails (choose a variant, tap Add)",
      overrides: { ...openProduct(FEW_VARIANTS_NUMBER), cartCalls: { failureMessage: "The cart could not be changed" } },
    },
    {
      key: "worst-case",
      label: "Worst case, 1,000 products with long names",
      overrides: { translations: LONG_TRANSLATIONS, server: { productCount: WORST_CASE_PRODUCT_COUNT, hasLongNames: true } },
    },
    {
      key: "worst-case-second-screen",
      label: "Worst case second screen",
      overrides: { translations: LONG_TRANSLATIONS, ...openProduct(MANY_VARIANTS_NUMBER, { productCount: WORST_CASE_PRODUCT_COUNT, hasLongNames: true }) },
    },
  ],
};
