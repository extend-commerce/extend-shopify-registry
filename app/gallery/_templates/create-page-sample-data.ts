import { EMPTY_CREATE_PRICE_LIST, toProductSelection, type CreatePriceListFields } from "@/registry/extend-shopify/blocks/create-page/create-price-list";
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
  /** The saved values: what Discard goes back to. */
  fields: CreatePriceListFields;
  /** What the merchant has typed and not saved. When it is set, the form opens dirty. */
  draft?: CreatePriceListFields;
  products: ProductPick[];
  save: CreateSaveMode;
};

const FILLED: CreatePriceListFields = {
  ...EMPTY_CREATE_PRICE_LIST,
  name: "Spring wholesale",
  description: "Prices for the spring catalog",
  catalogUrl: "https://example.com/prices",
};

const PRODUCT_KINDS = [
  "crew sweater",
  "wool scarf",
  "canvas tote",
  "linen shirt",
  "denim jacket",
  "cotton tee",
  "leather belt",
  "knit beanie",
  "chino trousers",
  "rain coat",
  "wool socks",
  "silk tie",
  "oxford shirt",
  "fleece vest",
  "canvas cap",
  "suede boots",
  "pleated skirt",
  "cargo shorts",
  "cashmere wrap",
  "quilted jacket",
];
const PRODUCT_COLORS = [
  "Navy",
  "Charcoal",
  "Oatmeal",
  "Forest",
  "Rust",
  "Ivory",
  "Slate",
  "Burgundy",
  "Sand",
  "Olive",
  "Indigo",
  "Stone",
];

// Every kind in every color, so no two titles repeat while the count stays under kinds times colors.
function productTitle(index: number): string {
  const color = PRODUCT_COLORS[Math.floor(index / PRODUCT_KINDS.length) % PRODUCT_COLORS.length];
  return `${color} ${PRODUCT_KINDS[index % PRODUCT_KINDS.length]}`;
}

function makeProducts(count: number, firstTitle?: string): ProductPick[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `gid://shopify/Product/${index + 1}`,
    title: index === 0 && firstTitle !== undefined ? firstTitle : productTitle(index),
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
  productSelection: toProductSelection(WORST_CASE_PRODUCTS),
};

function withProducts(fields: CreatePriceListFields, products: ProductPick[], save: CreateSaveMode): CreatePageScene {
  return { fields: { ...fields, productSelection: toProductSelection(products) }, products, save };
}

// A create page has nothing saved, so a typed draft opens with the save bar already showing.
function withDraft(draft: CreatePriceListFields, save: CreateSaveMode): CreatePageScene {
  return { fields: EMPTY_CREATE_PRICE_LIST, draft, products: [], save };
}

const INVALID_DRAFT: CreatePriceListFields = { ...FILLED, name: "", catalogUrl: "example.com" };

export function getCreatePageScene(state: string): CreatePageScene {
  if (state === "dirty") return withDraft(FILLED, "succeed");
  if (state === "invalid") return withDraft(INVALID_DRAFT, "succeed");
  if (state === "saving") return withDraft(FILLED, "slow");
  if (state === "save-failed") return withDraft(FILLED, "fail");
  if (state === "unfinished") return withDraft(FILLED, "hang");
  if (state === "created") return withDraft(FILLED, "succeed");
  if (state === "nothing-picked") return withProducts(FILLED, [], "succeed");
  if (state === "many-products") return withProducts(FILLED, MANY_PRODUCTS, "succeed");
  if (state === "worst-case") return { fields: WORST_CASE_FIELDS, products: WORST_CASE_PRODUCTS, save: "succeed" };
  return { fields: EMPTY_CREATE_PRICE_LIST, products: [], save: "succeed" };
}
