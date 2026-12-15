import translations from "@/registry/extend-shopify/checkout/checkout-product-offer/locales/en.default.json";

import { createCartLine } from "../apis/cart-model";
import type { GraphqlFixture } from "../../_pos/apis/fetch-stand-in";
import type { CatalogueVariant } from "../apis/extension-stand-in-settings";
import type { ExtensionScenario } from "./extension-scenario";
import { ALL_INSTRUCTIONS_ALLOWED, SAMPLE_CATALOGUE, SAMPLE_LINES, createStandInSettings, createVariant } from "./sample-stand-in-settings";

const WRAP_ID = "gid://shopify/ProductVariant/1004";
const POUR_OVER_ID = "gid://shopify/ProductVariant/1005";
const NEVER_ANSWERS_MS = 600_000;
const SLOW_ANSWER_MS = 1_500;
const LATE_ANSWER_MS = 11_000;

type OfferNode = {
  id: string;
  title: string;
  availableForSale: boolean;
  image: { url: string; altText: string } | null;
  price: { amount: string; currencyCode: string };
  product: { title: string; featuredImage: { url: string; altText: string } | null };
};

/** A flat colour square as an image, so the preview shows a thumbnail without a request to anyone's server. */
function createSwatch(colour: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${colour}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function createOfferAnswer(nodes: (OfferNode | null)[]): GraphqlFixture {
  return { data: { nodes } };
}

const BEESWAX_WRAP: OfferNode = {
  id: WRAP_ID,
  title: "Honey",
  availableForSale: true,
  image: { url: createSwatch("#d9a441"), altText: "Large beeswax wrap in honey yellow, folded" },
  price: { amount: "14.0", currencyCode: "USD" },
  product: { title: "Beeswax wrap, large", featuredImage: null },
};

// A product with one variant: Shopify names it "Default Title", and the block leaves that out.
const POUR_OVER_SET: OfferNode = {
  id: POUR_OVER_ID,
  title: "Default Title",
  availableForSale: true,
  image: null,
  price: { amount: "64.0", currencyCode: "USD" },
  product: { title: "Stoneware pour-over set", featuredImage: { url: createSwatch("#5b6770"), altText: "Slate stoneware pour-over dripper with two cups" } },
};

const WORST_CASE_WRAP: OfferNode = {
  ...BEESWAX_WRAP,
  title: "Extra large, honey yellow with the hand-stitched edge",
  price: { amount: "12999.99", currencyCode: "USD" },
  product: { title: "Hand-dyed indigo linen tablecloth with hemstitched border, extra long, seats ten to twelve", featuredImage: null },
};

const WORST_CASE_POUR_OVER: OfferNode = {
  ...POUR_OVER_SET,
  product: { title: "Supercalifragilisticexpialidocious-handwoven-organic-cotton-bath-towel-collection", featuredImage: null },
  image: { url: createSwatch("#8a6f5a"), altText: "Folded bath towels" },
};

const OFFER_CATALOGUE: Readonly<Record<string, CatalogueVariant>> = {
  ...SAMPLE_CATALOGUE,
  [POUR_OVER_ID]: createVariant(1005, "Stoneware pour-over set", "Slate", 64, "Field Linen", "Kitchen"),
};

function requireCatalogued(id: string): CatalogueVariant {
  const variant = OFFER_CATALOGUE[id];
  if (!variant) throw new Error(`The offer catalogue has no variant ${id}.`);
  return variant;
}

const WRAP_IN_CART = createCartLine("gid://shopify/CartLine/4", requireCatalogued(WRAP_ID), 1, [], "USD");

const OFFER_SETTINGS = { first_variant: WRAP_ID, second_variant: POUR_OVER_ID };

export const CHECKOUT_PRODUCT_OFFER_SCENARIO: ExtensionScenario = {
  name: "checkout-product-offer",
  targets: [{ target: "purchase.checkout.block.render", module: "ProductOffer" }],
  base: createStandInSettings({
    translations,
    settings: OFFER_SETTINGS,
    capabilities: ["api_access"],
    lines: SAMPLE_LINES,
    catalogue: OFFER_CATALOGUE,
  }),
  graphql: { OfferVariants: createOfferAnswer([BEESWAX_WRAP, POUR_OVER_SET]) },
  appServer: {},
  states: [
    { key: "offers", label: "Two offers", overrides: {} },
    { key: "one-in-cart", label: "One already in the cart", overrides: { standIn: { lines: [...SAMPLE_LINES, WRAP_IN_CART] } } },
    { key: "loading", label: "Loading", overrides: { fetch: { delayMs: NEVER_ANSWERS_MS } } },
    { key: "nothing-to-offer", label: "Nothing to offer", overrides: { graphql: { OfferVariants: createOfferAnswer([{ ...BEESWAX_WRAP, availableForSale: false }, null]) } } },
    { key: "load-fails", label: "Offer did not load", overrides: { graphql: { OfferVariants: { errors: [{ message: "Throttled" }] } } } },
    { key: "adding", label: "Adding", overrides: { standIn: { changes: { cartLines: { delayMs: SLOW_ANSWER_MS } } } } },
    { key: "add-fails", label: "Add fails", overrides: { standIn: { changes: { cartLines: { failureMessage: "Inventory check failed" } } } } },
    { key: "add-late", label: "Add answers after 10 seconds", overrides: { standIn: { changes: { cartLines: { delayMs: LATE_ANSWER_MS } } } } },
    {
      key: "not-allowed",
      label: "Instructions say no",
      overrides: { standIn: { instructions: { ...ALL_INSTRUCTIONS_ALLOWED, lines: { canAddCartLine: false, canRemoveCartLine: false, canUpdateCartLine: false } } } },
    },
    {
      key: "worst-case",
      label: "Worst case",
      overrides: {
        graphql: { OfferVariants: createOfferAnswer([WORST_CASE_WRAP, WORST_CASE_POUR_OVER]) },
        standIn: { settings: { ...OFFER_SETTINGS, heading: "Customers who bought these also added one of them to their order" } },
      },
    },
  ],
};
