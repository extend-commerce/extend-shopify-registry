import type { Navigation } from "@shopify/ui-extensions/customer-account";

import type { FetchStandIn } from "../../_pos/apis/fetch-stand-in";
import { createAccountNavigationStandIn } from "./account-navigation-stand-in";
import { createAccountStandIn } from "./account-stand-in";
import { createCheckoutStandIn, createThankYouStandIn } from "./checkout-stand-in";
import type { ExtensionHostEvents, ExtensionStandInSettings } from "./extension-stand-in-settings";
import { describeNotDrawn, failOnMissingApi } from "./missing-api";
import { isPreviewAccountTarget, isPreviewCheckoutTarget, type PreviewAccountTarget, type PreviewCheckoutTarget } from "./preview-targets";
import { createQueryStandIn } from "./query-stand-in";
import { createRememberedSignalFactory, type SignalClassMemory } from "./remembered-signal-factory";
import type { SummarySource } from "./summary-source";

export interface ExtensionStandIn {
  /** Installed as `window.shopify`. */
  shopify: object;
  /** Installed as `window.navigation`. Only customer account extensions have it. */
  navigation: Navigation | undefined;
  /** What the host's own order summary follows. */
  summary: SummarySource;
  /** The host calls it before it runs a target, so `shopify.extension.target` and the members that depend on the target follow it. */
  setTarget(target: string): void;
}

function describeMissingCheckoutMember(kind: ExtensionStandInSettings["kind"], member: string): string {
  if (kind === "thank-you" && member.startsWith("apply")) return `shopify.${member} is not on a thank-you target. Shopify gives the apply methods to checkout step targets only, and the order is already placed.`;
  if (kind === "checkout" && member === "orderConfirmation") return "shopify.orderConfirmation is only on thank-you targets.";
  return describeNotDrawn(member);
}

function createReaders(): { setTarget(target: string): void; readCheckoutTarget(): PreviewCheckoutTarget; readAccountTarget(): PreviewAccountTarget } {
  let currentTarget = "";
  return {
    setTarget(target) {
      currentTarget = target;
    },
    readCheckoutTarget() {
      if (!isPreviewCheckoutTarget(currentTarget)) throw new Error(`"${currentTarget}" is not a checkout target the preview draws.`);
      return currentTarget;
    },
    readAccountTarget() {
      if (!isPreviewAccountTarget(currentTarget)) throw new Error(`"${currentTarget}" is not a customer account target the preview draws.`);
      return currentTarget;
    },
  };
}

/**
 * Builds the `shopify` global, and for customer accounts the `navigation` global, of one preview run. Reads give
 * signals and writes change them, so a cart change shows up in `lines` and `cost`. A member nobody drew throws and names itself.
 * `signalMemory` carries the `Signal` class from one run on a page to the next.
 */
export function createExtensionStandIn(settings: ExtensionStandInSettings, hostEvents: ExtensionHostEvents, fetchStandIn: FetchStandIn, signalMemory: SignalClassMemory = { signalClass: undefined }): ExtensionStandIn {
  const signals = createRememberedSignalFactory(signalMemory);
  const query = createQueryStandIn(fetchStandIn);
  const { setTarget, readCheckoutTarget, readAccountTarget } = createReaders();

  if (settings.kind === "customer-account") {
    const { shopify, summary } = createAccountStandIn(signals, settings, query, hostEvents, readAccountTarget);
    return { shopify: failOnMissingApi(shopify, describeNotDrawn), navigation: createAccountNavigationStandIn(null, (url) => hostEvents.navigate(url)), summary, setTarget };
  }
  if (settings.kind === "thank-you") {
    const { shopify, summary } = createThankYouStandIn(signals, settings, query, readCheckoutTarget);
    return { shopify: failOnMissingApi(shopify, (member) => describeMissingCheckoutMember("thank-you", member)), navigation: undefined, summary, setTarget };
  }
  const { shopify, summary } = createCheckoutStandIn(signals, settings, query, readCheckoutTarget);
  return { shopify: failOnMissingApi(shopify, (member) => describeMissingCheckoutMember("checkout", member)), navigation: undefined, summary, setTarget };
}
