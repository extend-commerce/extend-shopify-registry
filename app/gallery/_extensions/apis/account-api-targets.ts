import type { ApiForExtension, ExtensionTarget } from "@shopify/ui-extensions/customer-account";

/** The customer account targets whose package type gives them an API member. Computed from the types, so the lists below cannot drift. */
type TargetsWithMember<Member extends string> = { [Target in ExtensionTarget]: Member extends keyof ApiForExtension<Target> ? Target : never }[ExtensionTarget];

type IsExactly<Actual, Expected> = [Actual] extends [Expected] ? ([Expected] extends [Actual] ? true : false) : false;
type AssertTrue<Value extends true> = Value;

/** Targets that have `shopify.order`, `shopify.lines`, `shopify.cost` and the rest of `OrderStatusApi`. */
export const ORDER_STATUS_API_TARGETS = [
  "customer-account.order-status.block.render",
  "customer-account.order-status.announcement.render",
  "customer-account.order-status.cart-line-item.render-after",
  "customer-account.order-status.cart-line-list.render-after",
  "customer-account.order-status.return-details.render-after",
  "customer-account.order-status.fulfillment-details.render-after",
  "customer-account.order-status.unfulfilled-items.render-after",
  "customer-account.order-status.payment-details.render-after",
  "customer-account.order-status.customer-information.render-after",
  "customer-account.order.page.render",
] as const satisfies readonly TargetsWithMember<"order">[];

/** Targets that have `shopify.orderId`. */
export const ORDER_ID_API_TARGETS = ["customer-account.order.action.menu-item.render", "customer-account.order.action.render"] as const satisfies readonly TargetsWithMember<"orderId">[];

/** Targets that have `shopify.close()`. */
export const CLOSE_API_TARGETS = ["customer-account.order.action.render"] as const satisfies readonly TargetsWithMember<"close">[];

// A package update that gives a target one of these members and leaves it out of a list above fails the type-check here.
export type OrderStatusListIsComplete = AssertTrue<IsExactly<(typeof ORDER_STATUS_API_TARGETS)[number], TargetsWithMember<"order">>>;
export type OrderIdListIsComplete = AssertTrue<IsExactly<(typeof ORDER_ID_API_TARGETS)[number], TargetsWithMember<"orderId">>>;
export type CloseListIsComplete = AssertTrue<IsExactly<(typeof CLOSE_API_TARGETS)[number], TargetsWithMember<"close">>>;

function includesTarget(targets: readonly string[], target: string): boolean {
  return targets.includes(target);
}

export function hasOrderStatusApi(target: string): boolean {
  return includesTarget(ORDER_STATUS_API_TARGETS, target);
}

export function hasOrderIdApi(target: string): boolean {
  return includesTarget(ORDER_ID_API_TARGETS, target);
}

export function hasCloseApi(target: string): boolean {
  return includesTarget(CLOSE_API_TARGETS, target);
}
