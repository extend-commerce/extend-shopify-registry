import type {
  AppMetafieldEntry,
  Attribute,
  Capability,
  CartInstructions,
  CartLine,
  CurrencyCode,
  Customer,
  ExtensionSettings,
  Market,
  OrderConfirmationApi,
  ProductVariant,
  Shop,
  ShippingAddress,
  Timezone,
} from "@shopify/ui-extensions/checkout";
import type { CountryCode, Order } from "@shopify/ui-extensions/customer-account";

import type { TranslationTree } from "../../_pos/apis/stand-in-settings";

export type { TranslationTree };

/** What `shopify.orderConfirmation.value` holds. The package does not export the record itself. */
export type OrderConfirmationRecord = OrderConfirmationApi["orderConfirmation"]["value"];

/** Which `shopify` global a preview installs. The thank-you page has the checkout reads and none of the writes. */
export type StandInKind = "checkout" | "thank-you" | "customer-account";

/** A variant the preview's cart can add. The merchandise is the package's own type, so a scenario cannot invent a member. */
export interface CatalogueVariant {
  merchandise: ProductVariant;
  /** The price of one unit, in the currency of the stand-in. */
  price: number;
}

/** Changes a stand-in write can be asked to treat differently, one entry per `shopify.apply...Change` method. */
export type ChangeKind = "cartLines" | "note" | "attribute" | "metafield" | "discountCode";

/** What one kind of write does. A delay holds the answer back and applies the change only when it ends, so a slow write can land late. */
export interface ChangeBehaviour {
  /** Wait before the change applies and the call resolves, in milliseconds. */
  delayMs?: number;
  /** Resolve with `{ type: "error", message }` and change nothing. The call does not throw, as in checkout. */
  failureMessage?: string;
}

export type ChangeBehaviours = Partial<Record<ChangeKind, ChangeBehaviour>>;

/** A discount code the preview accepts. A percentage or a fixed amount, taken off the subtotal. */
export interface DiscountCodeRule {
  percentage?: number;
  amount?: number;
}

export interface LocalizationSettings {
  language: string;
  country: CountryCode;
  currencyCode: CurrencyCode;
  timezone: Timezone;
  market: Market;
}

/** What a customer account page knows. Shopify gives an order action only the id, and an order page the record. */
export interface AccountSettings {
  order?: Order;
  orderId?: string;
  customerId?: string;
  purchasingCompany?: { companyId: string; locationId?: string };
}

/** Plain data, so a server page can hand it to the client host. A member only one kind reads is ignored by the others. */
export interface ExtensionStandInSettings {
  kind: StandInKind;
  translations: TranslationTree;
  /** The merchant's values for the extension's settings, as `shopify.settings.value` gives them. */
  settings: ExtensionSettings;
  /** What the extension's toml turns on. `shopify.query` needs `api_access` and an app server needs `network_access`. */
  capabilities: Capability[];
  localization: LocalizationSettings;
  shop: Shop;
  /** The lines of the cart, or of the order on a customer account page. */
  lines: CartLine[];
  shippingAmount?: number;
  taxAmount?: number;
  /** Checkout only. The variants `addCartLine` knows by merchandise id. */
  catalogue: Readonly<Record<string, CatalogueVariant>>;
  note?: string;
  attributes: Attribute[];
  appMetafields: AppMetafieldEntry[];
  /** The codes the cart accepts. Any other code resolves with an error. */
  discountRules: Readonly<Record<string, DiscountCodeRule>>;
  appliedDiscountCodes: string[];
  /** What `shopify.instructions.value` says the buyer can do. A write the instructions refuse resolves with an error. */
  instructions: CartInstructions;
  changes: ChangeBehaviours;
  buyerIdentity?: { customer?: Customer; email?: string; phone?: string };
  shippingAddress?: ShippingAddress;
  orderConfirmation?: OrderConfirmationRecord;
  /** Customer account only. */
  account: AccountSettings;
  /** What `shopify.storage` already holds when the extension starts, by key. Checkout only. */
  storedValues?: Readonly<Record<string, unknown>>;
}

/** What a stand-in asks the host to do. */
export interface ExtensionHostEvents {
  /** Shows a toast and returns what hides it again. */
  showToast(message: string): () => void;
  /** `shopify.close()` of an order action. */
  closeModal(): void;
  /** `navigation.navigate()` and a link the buyer follows, so the host can say where it would go. */
  navigate(url: string): void;
}

export const EXTENSION_API_VERSION = "2026-10";
export const PREVIEW_SESSION_TOKEN = "preview-session-token";
