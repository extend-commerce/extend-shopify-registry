import { EMPTY_CREATE_PRICE_LIST, type CreatePriceListFields } from "@/registry/extend-shopify/blocks/create-page/create-price-list";
import { type ProductPick } from "@/registry/extend-shopify/blocks/products-section/product-picks";

const MANY_PRODUCT_COUNT = 240;
const LONG_NAME =
  "International distributor contract pricing for enterprise accounts with annual volume commitments and regional exceptions";
const LONG_DESCRIPTION =
  "This price list covers every region the wholesale team sells into, including seasonal exceptions, contract minimums and the accounts that reorder by the pallet.";
const LONG_PRODUCT_TITLE = "Alexandria Montgomery-Featherstonehaugh merino crew neck sweater with contrast tipping";
const LONG_VARIANT = "Extra small, tall, washed indigo with contrast stitch";

export type CreateSaveMode = "succeed" | "fail" | "hang" | "slow";

export type CreatePageScene = {
  fields: CreatePriceListFields;
  products: ProductPick[];
  save: CreateSaveMode;
};

const FILLED: CreatePriceListFields = {
  ...EMPTY_CREATE_PRICE_LIST,
  name: "Spring wholesale",
  description: "Prices for the spring catalog",
  catalogUrl: "https://example.com/prices",
};

function makeProducts(count: number, firstTitle = "Blue sweater"): ProductPick[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `gid://shopify/Product/${index + 1}`,
    title: index === 0 ? firstTitle : `Product ${index + 1}`,
    variantIds: [`gid://shopify/ProductVariant/${index + 1}`],
    variantTitles: index % 7 === 0 ? ["Small", "Large"] : [],
  }));
}

const MANY_PRODUCTS = makeProducts(MANY_PRODUCT_COUNT);
const WORST_CASE_PRODUCTS = makeProducts(MANY_PRODUCT_COUNT, LONG_PRODUCT_TITLE).map((product, index) =>
  index === 0 ? { ...product, variantTitles: [LONG_VARIANT] } : product,
);

const WORST_CASE_FIELDS: CreatePriceListFields = {
  name: LONG_NAME,
  description: LONG_DESCRIPTION,
  catalogUrl: "https://example.com/wholesale/international-distributor-contract-pricing-for-enterprise-accounts",
  adjustment: "percent",
  percentOff: "100",
  productIds: WORST_CASE_PRODUCTS.map((product) => product.id),
};

function withProducts(fields: CreatePriceListFields, products: ProductPick[], save: CreateSaveMode): CreatePageScene {
  return { fields: { ...fields, productIds: products.map((product) => product.id) }, products, save };
}

export function getCreatePageScene(state: string): CreatePageScene {
  if (state === "nothing-picked" || state === "dirty" || state === "invalid") return withProducts(FILLED, [], "succeed");
  if (state === "many-products") return withProducts(FILLED, MANY_PRODUCTS, "succeed");
  if (state === "worst-case") return { fields: WORST_CASE_FIELDS, products: WORST_CASE_PRODUCTS, save: "succeed" };
  if (state === "save-failed") return withProducts(FILLED, [], "fail");
  if (state === "unfinished") return withProducts(FILLED, [], "hang");
  if (state === "saving") return withProducts(FILLED, [], "slow");
  if (state === "created") return withProducts(FILLED, [], "succeed");
  return { fields: EMPTY_CREATE_PRICE_LIST, products: [], save: "succeed" };
}
