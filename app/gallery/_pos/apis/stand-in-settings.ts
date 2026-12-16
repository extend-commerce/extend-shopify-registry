import type { Cart, ConnectivityStateSeverity, CustomerApiContent, DraftOrderApiContent, LineItem, OrderApiContent, ProductApiContent, Session } from "@shopify/ui-extensions/point-of-sale";

export type PosDevice = "ipad" | "iphone";

/** A locale file: a string, or an object of plural forms (`one`, `other`...) for a key that takes `count`. */
export interface TranslationTree {
  [key: string]: string | TranslationTree;
}

/** A variant the preview's cart knows, so `cart.addLineItem(variantId, quantity)` has a title and a price. */
export interface CatalogueVariant {
  title: string;
  price: number;
  productId: number;
}

/** The ids the POS context APIs give. POS hands ids and not records, so a scenario sets only the ones its target has. */
export interface StandInContext {
  customer?: CustomerApiContent;
  order?: OrderApiContent;
  draftOrder?: DraftOrderApiContent;
  product?: ProductApiContent;
  cartLineItem?: LineItem;
}

/** Makes the cart's working methods slow or fail, so a gallery state can show a button's loading state and a failed call. */
export interface CartCallSettings {
  /** Wait before every cart call answers, in milliseconds. */
  delayMs?: number;
  /** Reject every cart call with an error that carries this message. */
  failureMessage?: string;
  /** Rejects one method after the delay, and lets the others change the cart. */
  methodFailures?: Partial<Record<"setLineItemDiscount" | "addLineItemProperties" | "removeLineItemDiscount", string>>;
}

/** Plain data, so a server page can hand it to the client host. */
export interface StandInSettings {
  device: PosDevice;
  connectivity: ConnectivityStateSeverity;
  cart: Partial<Cart>;
  cartCalls?: CartCallSettings;
  catalogue: Record<string, CatalogueVariant>;
  /** Knows variants the plain `catalogue` does not hold, for a scenario whose shop has too many to list. */
  lookupVariant?: (variantId: number) => CatalogueVariant | undefined;
  context: StandInContext;
  translations: TranslationTree;
  session: Partial<Session>;
}

/** What the stand-ins ask the host to do. */
export interface StandInHostEvents {
  presentModal(): void;
  showToast(message: string): void;
  closeModal(): void;
}

export const DIRECT_API_URL = "shopify:admin/api/graphql.json";
export const PREVIEW_SESSION_TOKEN = "preview-session-token";
export const API_VERSION = "2026-10";
