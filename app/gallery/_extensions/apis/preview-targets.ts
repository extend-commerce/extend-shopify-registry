import type { ExtensionTarget as AccountTarget } from "@shopify/ui-extensions/customer-account";
import type { ExtensionTarget as CheckoutTarget } from "@shopify/ui-extensions/checkout";

/** The checkout targets the preview has a host for. A later template that needs another one adds it here and in the host map. */
export const PREVIEW_CHECKOUT_TARGETS = ["purchase.checkout.block.render", "purchase.thank-you.block.render"] as const satisfies readonly CheckoutTarget[];

/** The customer account targets the preview has a host for. */
export const PREVIEW_ACCOUNT_TARGETS = [
  "customer-account.order-status.block.render",
  "customer-account.order-index.block.render",
  "customer-account.profile.block.render",
  "customer-account.page.render",
  "customer-account.order.page.render",
  "customer-account.order.action.menu-item.render",
  "customer-account.order.action.render",
] as const satisfies readonly AccountTarget[];

export type PreviewCheckoutTarget = (typeof PREVIEW_CHECKOUT_TARGETS)[number];
export type PreviewAccountTarget = (typeof PREVIEW_ACCOUNT_TARGETS)[number];
export type PreviewTarget = PreviewCheckoutTarget | PreviewAccountTarget;

export function isPreviewCheckoutTarget(target: string): target is PreviewCheckoutTarget {
  return PREVIEW_CHECKOUT_TARGETS.some((known) => known === target);
}

export function isPreviewAccountTarget(target: string): target is PreviewAccountTarget {
  return PREVIEW_ACCOUNT_TARGETS.some((known) => known === target);
}

export function isPreviewTarget(target: string): target is PreviewTarget {
  return isPreviewCheckoutTarget(target) || isPreviewAccountTarget(target);
}
