import type { GraphqlFixture, GraphqlRequest, GraphqlServer } from "../apis/fetch-stand-in";
import type { CatalogueVariant } from "../apis/stand-in-settings";
import { readSearchWords, type SearchWord } from "./read-search-words";

/** What a gallery state can change about the invented shop that answers the pos-list-select template. */
export interface ListSelectServerOptions {
  /** How many products the shop has. */
  productCount?: number;
  /** Gives every title the length of a long marketing name. */
  hasLongNames?: boolean;
  /** The page after the first one never answers, so the list stays on "loading more". */
  isLoadMoreHeld?: boolean;
  /** The first this many requests for a later page fail, and the next one answers. */
  failedLoadMoreCount?: number;
}

const DEFAULT_PRODUCT_COUNT = 240;
const FIRST_PRODUCT_ID = 1000;
const VARIANT_ID_STRIDE = 1000;
const HELD_FOR_MS = 10 * 60 * 1000;
const ADJECTIVES = ["Canvas", "Linen", "Wool", "Ceramic", "Brass", "Oak", "Cotton", "Leather", "Glass", "Enamel", "Paper", "Clay"];
const NOUNS = ["tote", "mug", "scarf", "candle", "notebook", "apron", "planter", "tray", "lantern", "blanket"];
const LONG_NAME_SUFFIX = "limited edition hand-stitched heavyweight organic fabric with reinforced edges and a lifetime repair promise";
const SIZES = ["Small", "Medium", "Large", "Extra large"];
const MANY_VARIANTS = 120;
const FEW_VARIANTS = 4;
const CURSOR_PREFIX = "offset:";
const SHOP_CURRENCY = "USD";

/** A product as the template's list rows and navigation state describe it. */
export interface InventedProduct {
  id: string;
  title: string;
  imageUrl: string | null;
}

function productTitle(number: number, options: ListSelectServerOptions): string {
  const adjective = ADJECTIVES[number % ADJECTIVES.length];
  const noun = NOUNS[Math.floor(number / ADJECTIVES.length) % NOUNS.length];
  const base = `${adjective} ${noun} ${String(number).padStart(3, "0")}`;
  return options.hasLongNames ? `${base} ${LONG_NAME_SUFFIX}` : base;
}

/** Every fifth product has one variant, every eleventh has 120 and the rest have four. */
export function countVariants(number: number): number {
  if (number % 11 === 0) return MANY_VARIANTS;
  return number % 5 === 0 ? 1 : FEW_VARIANTS;
}

function basePrice(number: number): number {
  return 12 + (number % 9) * 6;
}

function variantPrice(number: number, variantIndex: number): number {
  return basePrice(number) + (variantIndex % FEW_VARIANTS) * 2;
}

function formatAmount(amount: number): string {
  return amount.toFixed(2);
}

function toMoney(amount: number) {
  return { amount: formatAmount(amount), currencyCode: SHOP_CURRENCY };
}

// A third of the products have no photo, scattered so that every kind of title has both looks.
function hasPhoto(number: number): boolean {
  return ((number * 37) % 101) % 3 !== 0;
}

function productImageUrl(number: number): string | null {
  if (!hasPhoto(number)) return null;
  const hue = (number * 47) % 360;
  const letter = ADJECTIVES[number % ADJECTIVES.length]?.charAt(0) ?? "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="hsl(${hue} 55% 78%)"/><text x="48" y="62" font-size="44" font-family="sans-serif" text-anchor="middle" fill="hsl(${hue} 45% 28%)">${letter}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function productId(number: number): string {
  return `gid://shopify/Product/${FIRST_PRODUCT_ID + number}`;
}

/** The product a row stands for, in the shape the template passes to the second screen. */
export function describeInventedProduct(number: number, options: ListSelectServerOptions = {}): InventedProduct {
  return { id: productId(number), title: productTitle(number, options), imageUrl: productImageUrl(number) };
}

function variantTitle(number: number, variantIndex: number): string {
  const count = countVariants(number);
  if (count === 1) return "Default Title";
  if (count === FEW_VARIANTS) return SIZES[variantIndex] ?? "";
  return `${SIZES[variantIndex % FEW_VARIANTS]} / Colour ${Math.floor(variantIndex / FEW_VARIANTS) + 1}`;
}

function variantNumericId(number: number, variantIndex: number): number {
  return (FIRST_PRODUCT_ID + number) * VARIANT_ID_STRIDE + variantIndex + 1;
}

function toProductNode(number: number, options: ListSelectServerOptions) {
  const count = countVariants(number);
  const prices = Array.from({ length: count }, (_, variantIndex) => variantPrice(number, variantIndex));
  const imageUrl = productImageUrl(number);
  return {
    id: productId(number),
    title: productTitle(number, options),
    variantsCount: { count },
    priceRangeV2: { minVariantPrice: toMoney(Math.min(...prices)), maxVariantPrice: toMoney(Math.max(...prices)) },
    featuredMedia: imageUrl === null ? null : { preview: { image: { url: imageUrl } } },
  };
}

function toVariantNode(number: number, variantIndex: number) {
  return {
    id: `gid://shopify/ProductVariant/${variantNumericId(number, variantIndex)}`,
    title: variantTitle(number, variantIndex),
    price: formatAmount(variantPrice(number, variantIndex)),
    // Every third variant has no SKU, so the rows show both looks.
    sku: variantIndex % 3 === 2 ? "" : `${String(number).padStart(3, "0")}-${variantIndex + 1}`,
  };
}

function matchesWords(title: string, words: SearchWord[]): boolean {
  const titleWords = title.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word !== "");
  return words.every((word) => titleWords.some((titleWord) => (word.isPrefix ? titleWord.startsWith(word.text) : titleWord === word.text)));
}

function readNumberVariable(variables: unknown, name: string): number | null {
  const value = typeof variables === "object" && variables !== null ? Reflect.get(variables, name) : undefined;
  return typeof value === "number" ? value : null;
}

function readStringVariable(variables: unknown, name: string): string | null {
  const value = typeof variables === "object" && variables !== null ? Reflect.get(variables, name) : undefined;
  return typeof value === "string" ? value : null;
}

function readOffset(cursor: string | null): number {
  if (cursor === null) return 0;
  return cursor.startsWith(CURSOR_PREFIX) ? Number(cursor.slice(CURSOR_PREFIX.length)) : Number.NaN;
}

function toConnection<Node>(numbers: number[], offset: number, pageSize: number, toNode: (number: number) => Node) {
  const page = numbers.slice(offset, offset + pageSize);
  const nextOffset = offset + page.length;
  return { nodes: page.map(toNode), pageInfo: { hasNextPage: nextOffset < numbers.length, endCursor: page.length === 0 ? null : `${CURSOR_PREFIX}${nextOffset}` } };
}

function rejectBadRequest(message: string): GraphqlFixture {
  return { errors: [{ message }] };
}

/**
 * An invented shop for the pos-list-select preview: products numbered from 1, each with variants, answering the two
 * operations the template sends, FindProducts and ProductVariants. It reads the search text the way Shopify does
 * (filters and syntax left out), pages with cursors and can hold or fail the page after the first.
 */
export function createListSelectServer(options: ListSelectServerOptions = {}): GraphqlServer {
  const productCount = options.productCount ?? DEFAULT_PRODUCT_COUNT;
  let remainingLoadMoreFailures = options.failedLoadMoreCount ?? 0;

  function answerFindProducts({ variables }: GraphqlRequest): GraphqlFixture {
    const pageSize = readNumberVariable(variables, "first") ?? 0;
    const after = readStringVariable(variables, "after");
    const offset = readOffset(after);
    const query = readStringVariable(variables, "query");
    if (pageSize < 1 || query === null || Number.isNaN(offset)) return rejectBadRequest("Variable $first, $after or $query is not valid.");
    if (after !== null && remainingLoadMoreFailures > 0) {
      remainingLoadMoreFailures -= 1;
      return rejectBadRequest("Throttled: try again in a moment.");
    }
    const words = readSearchWords(query);
    const numbers = Array.from({ length: productCount }, (_, index) => index + 1)
      .filter((number) => matchesWords(productTitle(number, options), words))
      // The template asks for sortKey TITLE.
      .sort((first, second) => productTitle(first, options).localeCompare(productTitle(second, options)));
    const answer = { data: { products: toConnection(numbers, offset, pageSize, (number) => toProductNode(number, options)) } };
    return after !== null && options.isLoadMoreHeld ? { ...answer, delayMs: HELD_FOR_MS } : answer;
  }

  function answerProductVariants({ variables }: GraphqlRequest): GraphqlFixture {
    const id = readStringVariable(variables, "id");
    const pageSize = readNumberVariable(variables, "first") ?? 0;
    const offset = readOffset(readStringVariable(variables, "after"));
    const number = id === null ? Number.NaN : Number(id.replace("gid://shopify/Product/", "")) - FIRST_PRODUCT_ID;
    if (pageSize < 1 || Number.isNaN(offset)) return rejectBadRequest("Variable $first or $after is not valid.");
    if (!Number.isInteger(number) || number < 1 || number > productCount) return { data: { shop: { currencyCode: SHOP_CURRENCY }, product: null } };
    const variantIndexes = Array.from({ length: countVariants(number) }, (_, index) => index);
    return { data: { shop: { currencyCode: SHOP_CURRENCY }, product: { variants: toConnection(variantIndexes, offset, pageSize, (variantIndex) => toVariantNode(number, variantIndex)) } } };
  }

  return (request) => {
    if (request.operationName === "FindProducts") return answerFindProducts(request);
    if (request.operationName === "ProductVariants") return answerProductVariants(request);
    return undefined;
  };
}

/** The cart stand-in's catalogue for the variants this shop invents, so Add to cart finds the one staff chose. */
export function lookupInventedVariant(variantId: number): CatalogueVariant | undefined {
  const number = Math.floor(variantId / VARIANT_ID_STRIDE) - FIRST_PRODUCT_ID;
  const variantIndex = (variantId % VARIANT_ID_STRIDE) - 1;
  if (number < 1 || variantIndex < 0 || variantIndex >= countVariants(number)) return undefined;
  return { title: productTitle(number, {}), price: variantPrice(number, variantIndex), productId: FIRST_PRODUCT_ID + number };
}
