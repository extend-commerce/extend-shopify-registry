import { createCartLine } from "@/app/gallery/_extensions/apis/cart-model";
import type { CatalogueVariant, ExtensionStandInSettings } from "@/app/gallery/_extensions/apis/extension-stand-in-settings";

/**
 * Sample data for the stand-in tests, the throwaway fixture extensions and template scenarios. A shop with three products,
 * USD prices, and a buyer in the United States. Varied on purpose, so a test cannot pass on ten copies of one row.
 */

export function createVariant(id: number, title: string, subtitle: string, price: number, vendor: string, productType: string): CatalogueVariant {
  return {
    price,
    merchandise: {
      type: "variant",
      id: `gid://shopify/ProductVariant/${id}`,
      title,
      subtitle,
      selectedOptions: [{ name: "Colour", value: subtitle }],
      product: { id: `gid://shopify/Product/${id}`, vendor, productType },
      requiresShipping: true,
    },
  };
}

export const SAMPLE_CATALOGUE: Readonly<Record<string, CatalogueVariant>> = Object.fromEntries(
  [
    createVariant(1001, "Canvas tote", "Natural", 48, "Harbour & Hand", "Bags"),
    createVariant(1002, "Enamel camp mug", "Speckled blue", 18, "Harbour & Hand", "Kitchen"),
    createVariant(1003, "Linen napkins, set of four", "Oat", 32, "Field Linen", "Table"),
    createVariant(1004, "Beeswax wrap, large", "Honey", 14, "Field Linen", "Kitchen"),
  ].map((variant) => [variant.merchandise.id, variant]),
);

function requireVariant(id: number): CatalogueVariant {
  const variant = SAMPLE_CATALOGUE[`gid://shopify/ProductVariant/${id}`];
  if (!variant) throw new Error(`The sample catalogue has no variant ${id}.`);
  return variant;
}

export const SAMPLE_LINES = [
  createCartLine("gid://shopify/CartLine/1", requireVariant(1001), 1, [], "USD"),
  createCartLine("gid://shopify/CartLine/2", requireVariant(1002), 2, [], "USD"),
  createCartLine("gid://shopify/CartLine/3", requireVariant(1003), 1, [], "USD"),
];

export const ALL_INSTRUCTIONS_ALLOWED: ExtensionStandInSettings["instructions"] = {
  attributes: { canUpdateAttributes: true },
  delivery: { canSelectCustomAddress: true },
  discounts: { canUpdateDiscountCodes: true },
  lines: { canAddCartLine: true, canRemoveCartLine: true, canUpdateCartLine: true },
  metafields: { canSetCartMetafields: true, canDeleteCartMetafield: true },
  notes: { canUpdateNote: true },
};

export const SAMPLE_TRANSLATIONS = { greeting: "Hello", itemCount: { one: "{{count}} item", other: "{{count}} items" } };

/** Settings for a checkout step target. A test replaces what it cares about. */
export function createStandInSettings(overrides: Partial<ExtensionStandInSettings> = {}): ExtensionStandInSettings {
  return {
    kind: "checkout",
    translations: SAMPLE_TRANSLATIONS,
    settings: {},
    capabilities: ["api_access"],
    localization: { language: "en", country: "US", currencyCode: "USD", timezone: "America/New_York", market: { id: "gid://shopify/Market/1", handle: "us" } },
    shop: { id: "gid://shopify/Shop/1", name: "Harbour & Hand", myshopifyDomain: "harbour-and-hand.myshopify.com", storefrontUrl: "https://harbour-and-hand.example" },
    lines: SAMPLE_LINES,
    shippingAmount: 6.5,
    taxAmount: 8.25,
    catalogue: SAMPLE_CATALOGUE,
    attributes: [],
    appMetafields: [],
    discountRules: { WELCOME10: { percentage: 10 }, FIVEOFF: { amount: 5 } },
    appliedDiscountCodes: [],
    instructions: ALL_INSTRUCTIONS_ALLOWED,
    changes: {},
    account: {},
    ...overrides,
  };
}
