export type ExtensionTargetSurface = "checkout" | "customer-account";

export type ExtensionTargetKind = "block" | "static" | "full-page" | "runnable";

export type ExtensionTarget = {
  name: string;
  surface: ExtensionTargetSurface;
  kind: ExtensionTargetKind;
  /** The s-* tags the target allows. Empty when the target renders no UI. */
  tags: readonly string[];
};

export type DeprecatedExtensionTarget = {
  name: string;
  /** The current target names that replace it. Empty when no current target takes its place. */
  replacements: readonly string[];
};

// The targets, tags and deprecations of @shopify/ui-extensions 2026.10.3. This is committed data, because the
// deployed server does not ship the dev packages. extension-targets.test.ts compares it with the installed package,
// so a new target or tag fails that test until someone has looked at it and added it here.

/** The tags of the thank-you announcement target: every checkout tag. */
const THANK_YOU_TAGS: readonly string[] = [
  "s-abbreviation", "s-announcement", "s-badge", "s-banner", "s-box", "s-button", "s-chat", "s-checkbox", "s-chip",
  "s-choice", "s-choice-list", "s-clickable", "s-clickable-chip", "s-clipboard-item", "s-consent-checkbox",
  "s-consent-phone-field", "s-date-field", "s-date-picker", "s-details", "s-divider", "s-drop-zone", "s-email-field",
  "s-form", "s-grid", "s-grid-item", "s-heading", "s-icon", "s-image", "s-link", "s-list-item", "s-map",
  "s-map-marker", "s-modal", "s-money-field", "s-number-field", "s-option", "s-ordered-list", "s-paragraph",
  "s-password-field", "s-payment-icon", "s-phone-field", "s-popover", "s-press-button", "s-product-thumbnail",
  "s-progress", "s-qr-code", "s-query-container", "s-scroll-box", "s-section", "s-select", "s-sheet",
  "s-skeleton-paragraph", "s-spinner", "s-stack", "s-summary", "s-switch", "s-text", "s-text-area", "s-text-field",
  "s-time", "s-tooltip", "s-unordered-list", "s-url-field",
];

/** The tags that only customer accounts have. */
const CUSTOMER_ACCOUNT_ONLY_TAGS: readonly string[] = [
  "s-avatar", "s-button-group", "s-customer-account-action", "s-image-group", "s-menu", "s-page",
];

const CHECKOUT_TAGS = THANK_YOU_TAGS.filter((tag) => tag !== "s-announcement");
const CHECKOUT_TAGS_WITHOUT_IMAGE_AND_BANNER = CHECKOUT_TAGS.filter((tag) => tag !== "s-image" && tag !== "s-banner");
const CUSTOMER_ACCOUNT_TAGS = [...THANK_YOU_TAGS, ...CUSTOMER_ACCOUNT_ONLY_TAGS].sort();

const TAG_SETS = {
  checkout: CHECKOUT_TAGS,
  thankYou: THANK_YOU_TAGS,
  noImageBanner: CHECKOUT_TAGS_WITHOUT_IMAGE_AND_BANNER,
  chat: ["s-chat"],
  none: [],
  account: CUSTOMER_ACCOUNT_TAGS,
} as const satisfies Record<string, readonly string[]>;

type TagSetName = keyof typeof TAG_SETS;

const TARGET_ROWS: readonly (readonly [string, ExtensionTargetSurface, ExtensionTargetKind, TagSetName])[] = [
  ["purchase.checkout.actions.render-before", "checkout", "static", "checkout"],
  ["purchase.checkout.cart-line-list.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.cart-line-item.render-after", "checkout", "static", "checkout"],
  ["purchase.cart-line-item.line-components.render", "checkout", "static", "checkout"],
  ["purchase.checkout.contact.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.delivery-address.render-before", "checkout", "static", "checkout"],
  ["purchase.checkout.delivery-address.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.block.render", "checkout", "block", "checkout"],
  ["purchase.thank-you.block.render", "checkout", "block", "checkout"],
  ["purchase.thank-you.cart-line-item.render-after", "checkout", "static", "checkout"],
  ["purchase.thank-you.cart-line-list.render-after", "checkout", "static", "checkout"],
  ["purchase.thank-you.customer-information.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.gift-card.render", "checkout", "static", "noImageBanner"],
  ["purchase.checkout.payment-option-item.details.render", "checkout", "static", "noImageBanner"],
  ["purchase.checkout.payment-option-item.hosted-fields.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.payment-option-item.action-required.render", "checkout", "static", "checkout"],
  ["purchase.checkout.payment-method-list.render-before", "checkout", "static", "checkout"],
  ["purchase.checkout.payment-method-list.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.reductions.render-before", "checkout", "static", "checkout"],
  ["purchase.checkout.reductions.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.shipping-option-list.render-before", "checkout", "static", "checkout"],
  ["purchase.checkout.shipping-option-list.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.pickup-location-list.render-before", "checkout", "static", "checkout"],
  ["purchase.checkout.pickup-location-list.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.shipping-option-item.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.shipping-option-item.details.render", "checkout", "static", "checkout"],
  ["purchase.checkout.pickup-point-list.render-before", "checkout", "static", "checkout"],
  ["purchase.checkout.pickup-point-list.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.pickup-location-option-item.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.header.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.footer.render-after", "checkout", "static", "checkout"],
  ["purchase.checkout.chat.render", "checkout", "static", "chat"],
  ["purchase.thank-you.header.render-after", "checkout", "static", "checkout"],
  ["purchase.thank-you.footer.render-after", "checkout", "static", "checkout"],
  ["purchase.thank-you.chat.render", "checkout", "static", "chat"],
  ["purchase.thank-you.announcement.render", "checkout", "static", "thankYou"],
  ["purchase.address-autocomplete.suggest", "checkout", "runnable", "none"],
  ["purchase.address-autocomplete.format-suggestion", "checkout", "runnable", "none"],
  ["customer-account.order-status.block.render", "customer-account", "block", "account"],
  ["customer-account.order-status.announcement.render", "customer-account", "static", "account"],
  ["customer-account.order-status.cart-line-item.render-after", "customer-account", "static", "account"],
  ["customer-account.order-status.cart-line-list.render-after", "customer-account", "static", "account"],
  ["customer-account.order-status.return-details.render-after", "customer-account", "static", "account"],
  ["customer-account.order-status.fulfillment-details.render-after", "customer-account", "static", "account"],
  ["customer-account.order-status.unfulfilled-items.render-after", "customer-account", "static", "account"],
  ["customer-account.order-status.payment-details.render-after", "customer-account", "static", "account"],
  ["customer-account.order-status.customer-information.render-after", "customer-account", "static", "account"],
  ["customer-account.order.page.render", "customer-account", "full-page", "account"],
  ["customer-account.page.render", "customer-account", "full-page", "account"],
  ["customer-account.order-index.block.render", "customer-account", "block", "account"],
  ["customer-account.order-index.announcement.render", "customer-account", "static", "account"],
  ["customer-account.profile.block.render", "customer-account", "block", "account"],
  ["customer-account.profile.announcement.render", "customer-account", "static", "account"],
  ["customer-account.profile.addresses.render-after", "customer-account", "static", "account"],
  ["customer-account.footer.render-after", "customer-account", "static", "account"],
  ["customer-account.profile.payment.render-after", "customer-account", "static", "account"],
  ["customer-account.profile.company-details.render-after", "customer-account", "static", "account"],
  ["customer-account.profile.company-location-addresses.render-after", "customer-account", "static", "account"],
  ["customer-account.profile.company-location-payment.render-after", "customer-account", "static", "account"],
  ["customer-account.profile.company-location-staff.render-after", "customer-account", "static", "account"],
  ["customer-account.order.action.menu-item.render", "customer-account", "static", "account"],
  ["customer-account.order.action.render", "customer-account", "static", "account"],
];

const DEPRECATED_ROWS: readonly (readonly [string, readonly string[]])[] = [
  ["Checkout::Actions::RenderBefore", ["purchase.checkout.actions.render-before"]],
  ["Checkout::CartLines::RenderAfter", ["purchase.checkout.cart-line-list.render-after"]],
  ["Checkout::CartLineDetails::RenderAfter", ["purchase.checkout.cart-line-item.render-after"]],
  ["Checkout::CartLineDetails::RenderLineComponents", ["purchase.cart-line-item.line-components.render"]],
  ["Checkout::Contact::RenderAfter", ["purchase.checkout.contact.render-after"]],
  ["Checkout::CustomerInformation::RenderAfter", []],
  ["Checkout::DeliveryAddress::RenderBefore", ["purchase.checkout.delivery-address.render-before"]],
  ["Checkout::Dynamic::Render", ["purchase.checkout.block.render"]],
  ["Checkout::ThankYou::Dynamic::Render", ["purchase.thank-you.block.render"]],
  ["Checkout::ThankYou::CartLineDetails::RenderAfter", ["purchase.thank-you.cart-line-item.render-after"]],
  ["Checkout::ThankYou::CartLines::RenderAfter", ["purchase.thank-you.cart-line-list.render-after"]],
  ["Checkout::ThankYou::CustomerInformation::RenderAfter", ["purchase.thank-you.customer-information.render-after"]],
  ["Checkout::GiftCard::Render", ["purchase.checkout.gift-card.render"]],
  ["Checkout::PaymentMethod::Render", ["purchase.checkout.payment-option-item.details.render"]],
  ["Checkout::PaymentMethod::HostedFields::RenderAfter", ["purchase.checkout.payment-option-item.hosted-fields.render-after"]],
  ["Checkout::PaymentMethod::RenderRequiredAction", ["purchase.checkout.payment-option-item.action-required.render"]],
  ["Checkout::Reductions::RenderBefore", ["purchase.checkout.reductions.render-before"]],
  ["Checkout::Reductions::RenderAfter", ["purchase.checkout.reductions.render-after"]],
  ["Checkout::ShippingMethods::RenderBefore", ["purchase.checkout.shipping-option-list.render-before"]],
  ["Checkout::ShippingMethods::RenderAfter", ["purchase.checkout.shipping-option-list.render-after"]],
  ["Checkout::PickupLocations::RenderBefore", ["purchase.checkout.pickup-location-list.render-before"]],
  ["Checkout::PickupLocations::RenderAfter", ["purchase.checkout.pickup-location-list.render-after"]],
  ["Checkout::ShippingMethodDetails::RenderAfter", ["purchase.checkout.shipping-option-item.render-after"]],
  ["Checkout::ShippingMethodDetails::RenderExpanded", ["purchase.checkout.shipping-option-item.details.render"]],
  ["Checkout::PickupPoints::RenderBefore", ["purchase.checkout.pickup-point-list.render-before"]],
  ["Checkout::PickupPoints::RenderAfter", ["purchase.checkout.pickup-point-list.render-after"]],
];

export const EXTENSION_TARGETS: readonly ExtensionTarget[] = TARGET_ROWS.map(([name, surface, kind, tagSet]) => ({
  name,
  surface,
  kind,
  tags: TAG_SETS[tagSet],
}));

export const DEPRECATED_EXTENSION_TARGETS: readonly DeprecatedExtensionTarget[] = DEPRECATED_ROWS.map(([name, replacements]) => ({
  name,
  replacements,
}));

export function findExtensionTarget(name: string): ExtensionTarget | undefined {
  return EXTENSION_TARGETS.find((target) => target.name === name);
}

export function findDeprecatedExtensionTarget(name: string): DeprecatedExtensionTarget | undefined {
  return DEPRECATED_EXTENSION_TARGETS.find((target) => target.name === name);
}

/** Every s-* tag a surface knows. */
export function getSurfaceTags(surface: ExtensionTargetSurface): readonly string[] {
  return surface === "checkout" ? THANK_YOU_TAGS : CUSTOMER_ACCOUNT_TAGS;
}
