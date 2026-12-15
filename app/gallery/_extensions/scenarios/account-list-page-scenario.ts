import translations from "@/registry/extend-shopify/customer-account/account-list-page/locales/en.default.json";

import type { GraphqlFixture } from "../../_pos/apis/fetch-stand-in";
import type { AppServerAnswer } from "../apis/extension-fetch-stand-in";
import type { ExtensionScenario } from "./extension-scenario";
import { createStandInSettings } from "./sample-stand-in-settings";

const APP_SERVER_URL = "https://app.example.com";
const LIST_ROUTE = `GET ${APP_SERVER_URL}/wishlist`;
const REMOVE_ROUTE = `POST ${APP_SERVER_URL}/wishlist/remove`;
const PRODUCTS_OPERATION = "SavedProducts";
const NEVER_ANSWERS_MS = 600_000;
const PAST_TIMEOUT_MS = 11_000;
const LONG_TITLE = "Hand-dyed indigo linen tablecloth with hemstitched border, extra long, seats ten to twelve";

interface SampleProduct {
  title: string;
  price: string;
  colour: string;
  isAvailable?: boolean;
  /** The shop no longer sells it, so the Storefront API answers null for its id. */
  isGone?: boolean;
}

const SAMPLE_PRODUCTS: readonly SampleProduct[] = [
  { title: "Canvas tote, natural", price: "48.00", colour: "#d8cbb0" },
  { title: "Enamel camp mug, speckled blue", price: "18.00", colour: "#7f9fbd" },
  { title: "Linen napkins, set of four", price: "32.00", colour: "#e3dccb", isAvailable: false },
  { title: "Beeswax wrap, large", price: "14.00", colour: "#e1b94f" },
  { title: "Cedar-scented candle, small", price: "22.00", colour: "#8a6a4a", isGone: true },
];

// A flat square, so the preview never loads an outside image.
function createSwatch(colour: string): string {
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="${colour}"/></svg>`)}`;
}

function createProductId(index: number): string {
  return `gid://shopify/Product/${2000 + index}`;
}

function createListAnswer(products: readonly SampleProduct[]): AppServerAnswer {
  return { body: { items: products.map((product, index) => ({ id: `saved-${index + 1}`, productId: createProductId(index), title: product.title })) } };
}

function createProductsAnswer(products: readonly SampleProduct[]): GraphqlFixture {
  const nodes = products.map((product, index) =>
    product.isGone
      ? null
      : {
          id: createProductId(index),
          title: product.title,
          availableForSale: product.isAvailable !== false,
          featuredImage: { url: createSwatch(product.colour), altText: product.title },
          priceRange: { minVariantPrice: { amount: product.price, currencyCode: "USD" } },
        },
  );
  return { data: { nodes } };
}

function createManyProducts(count: number): SampleProduct[] {
  return Array.from({ length: count }, (_unused, index) => {
    const base = SAMPLE_PRODUCTS[index % SAMPLE_PRODUCTS.length];
    if (!base) throw new Error("The sample products are empty.");
    return index === 0 ? { ...base, title: LONG_TITLE, isGone: false } : { ...base, isGone: index % 7 === 4 };
  });
}

const MANY_PRODUCTS = createManyProducts(14);

export const ACCOUNT_LIST_PAGE_SCENARIO: ExtensionScenario = {
  name: "account-list-page",
  targets: [{ target: "customer-account.page.render", module: "SavedProductsPage" }],
  base: createStandInSettings({
    kind: "customer-account",
    translations,
    capabilities: ["api_access", "network_access"],
    settings: { browse_url: "https://harbour-and-hand.example/collections/all" },
    account: { customerId: "gid://shopify/Customer/77" },
  }),
  graphql: { [PRODUCTS_OPERATION]: createProductsAnswer(SAMPLE_PRODUCTS) },
  appServer: {
    [LIST_ROUTE]: createListAnswer(SAMPLE_PRODUCTS),
    [REMOVE_ROUTE]: { body: {} },
  },
  states: [
    { key: "ready", label: "List", overrides: {} },
    { key: "loading", label: "Loading", overrides: { fetch: { delayMs: NEVER_ANSWERS_MS } } },
    { key: "empty", label: "Empty", overrides: { appServer: { [LIST_ROUTE]: { body: { items: [] } } } } },
    { key: "empty-no-link", label: "Empty, no shop link set", overrides: { standIn: { settings: {} }, appServer: { [LIST_ROUTE]: { body: { items: [] } } } } },
    { key: "load-fails", label: "Load fails", overrides: { appServer: { [LIST_ROUTE]: { rejectWith: "Failed to fetch" } } } },
    { key: "products-fail", label: "Product lookup fails", overrides: { graphql: { [PRODUCTS_OPERATION]: { errors: [{ message: "Throttled" }] } } } },
    { key: "remove-fails", label: "Remove fails", overrides: { appServer: { [REMOVE_ROUTE]: { status: 500, body: { message: "Busy" } } } } },
    { key: "remove-slow", label: "Remove answers after 10 seconds", overrides: { appServer: { [REMOVE_ROUTE]: { delayMs: PAST_TIMEOUT_MS, body: {} } } } },
    { key: "worst-case", label: "Worst case", overrides: { appServer: { [LIST_ROUTE]: createListAnswer(MANY_PRODUCTS) }, graphql: { [PRODUCTS_OPERATION]: createProductsAnswer(MANY_PRODUCTS) } } },
  ],
};
