import { type FieldErrors } from "@/registry/extend-shopify/hooks/use-save-bar-form";
import { type ProductPick } from "../products-section/product-picks";

export const CREATE_SAVE_TIMEOUT_MS = 10_000;

export const ADJUSTMENT_OPTIONS = [
  { value: "none", label: "Same as standard prices" },
  { value: "percent", label: "Percent off" },
] as const;

export type PriceAdjustment = (typeof ADJUSTMENT_OPTIONS)[number]["value"];

export function isPriceAdjustment(value: string): value is PriceAdjustment {
  return ADJUSTMENT_OPTIONS.some((option) => option.value === value);
}

export type CreatePriceListFields = {
  name: string;
  description: string;
  catalogUrl: string;
  adjustment: PriceAdjustment;
  /** Kept as text, because that is what the number field gives back. Ignored unless adjustment is percent. */
  percentOff: string;
  productIds: string[];
};

export type CreatePriceListDraft = {
  name: string;
  description: string;
  catalogUrl: string;
  adjustment: PriceAdjustment;
  percentOff: string;
  products: ProductPick[];
};

export const EMPTY_CREATE_PRICE_LIST: CreatePriceListFields = {
  name: "",
  description: "",
  catalogUrl: "",
  adjustment: "none",
  percentOff: "",
  productIds: [],
};

export type IdempotencyKeyHolder = {
  /** The key every try of this create sends. */
  read: () => string;
  /** Call after a create succeeded, so the next price list gets its own key. */
  renew: () => void;
};

/** One key per create: it is made when the form opens and stays the same until a create succeeds. */
export function createIdempotencyKeyHolder(makeKey: () => string = () => crypto.randomUUID()): IdempotencyKeyHolder {
  let key = makeKey();
  return {
    read: () => key,
    renew: () => {
      key = makeKey();
    },
  };
}

export type CreateSaveFailure = "failed" | "unfinished";

/** A timeout rejects the wait. It cannot cancel the request, so the price list may still have been created. */
export class CreateSaveTimeoutError extends Error {
  constructor() {
    super("The save didn’t finish");
    this.name = "CreateSaveTimeoutError";
  }
}

export function readCreateSaveFailure(error: unknown): CreateSaveFailure {
  return error instanceof CreateSaveTimeoutError ? "unfinished" : "failed";
}

export function withCreateTimeout<T>(request: Promise<T>, waitMs = CREATE_SAVE_TIMEOUT_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new CreateSaveTimeoutError()), waitMs);
    request.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function isPercent(text: string): boolean {
  const percent = Number(text);
  return text.trim() !== "" && Number.isFinite(percent) && percent >= 0 && percent <= 100;
}

function isFullUrl(text: string): boolean {
  try {
    const url = new URL(text.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateCreatePriceList(fields: CreatePriceListFields): FieldErrors<CreatePriceListFields> {
  const errors: FieldErrors<CreatePriceListFields> = {};
  if (fields.name.trim() === "") errors.name = "Enter a price list name";
  if (!isFullUrl(fields.catalogUrl)) errors.catalogUrl = "Enter a full URL, like https://example.com/prices";
  if (fields.adjustment === "percent" && !isPercent(fields.percentOff)) {
    errors.percentOff = "Enter a percent from 0 to 100";
  }
  return errors;
}

export function productsForIds(ids: readonly string[], known: readonly ProductPick[]): ProductPick[] {
  const productsById = new Map(known.map((product) => [product.id, product]));
  return ids.flatMap((id) => {
    const product = productsById.get(id);
    return product ? [product] : [];
  });
}

export function mergeKnownProducts(current: readonly ProductPick[], next: readonly ProductPick[]): ProductPick[] {
  const productsById = new Map(current.map((product) => [product.id, product]));
  for (const product of next) productsById.set(product.id, product);
  return [...productsById.values()];
}

export function toCreatePriceListDraft(fields: CreatePriceListFields, known: readonly ProductPick[]): CreatePriceListDraft {
  return {
    name: fields.name,
    description: fields.description,
    catalogUrl: fields.catalogUrl,
    adjustment: fields.adjustment,
    percentOff: fields.adjustment === "percent" ? fields.percentOff : "",
    products: productsForIds(fields.productIds, known),
  };
}
