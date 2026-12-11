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

/** Plain data, so a server page can hand it to the client host. */
export interface StandInSettings {
  device: PosDevice;
  connectivity: ConnectivityStateSeverity;
  cart: Partial<Cart>;
  catalogue: Record<string, CatalogueVariant>;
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
