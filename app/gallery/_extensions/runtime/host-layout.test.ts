import { describe, expect, it } from "vitest";

import { ACCOUNT_PAGE_FIXTURE_SCENARIO, CHECKOUT_FIXTURE_SCENARIO, EXTENSION_FIXTURE_SCENARIOS, ORDER_ACTION_FIXTURE_SCENARIO, THANK_YOU_FIXTURE_SCENARIO } from "@/tests/fixtures/extension-scenarios";

import { PREVIEW_ACCOUNT_TARGETS, PREVIEW_CHECKOUT_TARGETS } from "../apis/preview-targets";
import type { ExtensionScenario } from "../scenarios/extension-scenario";
import { isModalOpenAtStart, readBundleUrl, resolveHostLayout } from "./host-layout";

function withTargets(targets: ExtensionScenario["targets"]): ExtensionScenario {
  return { ...CHECKOUT_FIXTURE_SCENARIO, targets };
}

describe("choosing the stand-in page", () => {
  it("puts a checkout block and a thank-you block on their own pages", () => {
    expect(resolveHostLayout(CHECKOUT_FIXTURE_SCENARIO)).toMatchObject({ kind: "checkout", entryPlacement: "block" });
    expect(resolveHostLayout(THANK_YOU_FIXTURE_SCENARIO)).toMatchObject({ kind: "thank-you", entryPlacement: "block" });
  });

  it("puts an order action's menu item on the order list and keeps its modal for later", () => {
    const layout = resolveHostLayout(ORDER_ACTION_FIXTURE_SCENARIO);
    expect(layout).toMatchObject({ kind: "order-list", entryPlacement: "menu-item" });
    expect(layout.modalTarget?.module).toBe("ActionModal");
  });

  it("puts a full page extension on the full page", () => {
    expect(resolveHostLayout(ACCOUNT_PAGE_FIXTURE_SCENARIO)).toMatchObject({ kind: "full-page", entryPlacement: "page" });
  });

  it("has a page for every target the preview knows", () => {
    for (const target of [...PREVIEW_CHECKOUT_TARGETS, ...PREVIEW_ACCOUNT_TARGETS]) {
      expect(() => resolveHostLayout(withTargets([{ target, module: "X" }])), target).not.toThrow(/no page/);
    }
  });

  it("gives every fixture scenario a layout", () => {
    expect(EXTENSION_FIXTURE_SCENARIOS.map((scenario) => resolveHostLayout(scenario).kind)).toEqual(["checkout", "thank-you", "order-status", "order-list", "profile", "full-page", "full-page"]);
  });

  it("names the target when the preview has no page for it", () => {
    expect(() => resolveHostLayout(withTargets([{ target: "purchase.cart-line-item.line-components.render", module: "X" }]))).toThrow("no page for the target purchase.cart-line-item.line-components.render");
  });

  it("refuses a menu item with no modal to open", () => {
    expect(() => resolveHostLayout(withTargets([{ target: "customer-account.order.action.menu-item.render", module: "X" }]))).toThrow("no customer-account.order.action.render target");
  });
});

describe("when the order action's modal is open", () => {
  it("is closed at first, and open when the state asks or the scenario has no menu item", () => {
    const layout = resolveHostLayout(ORDER_ACTION_FIXTURE_SCENARIO);
    expect(isModalOpenAtStart(layout, false)).toBe(false);
    expect(isModalOpenAtStart(layout, true)).toBe(true);
    const modalOnly = resolveHostLayout(withTargets([{ target: "customer-account.order.action.render", module: "M" }]));
    expect(isModalOpenAtStart(modalOnly, false)).toBe(true);
    expect(isModalOpenAtStart(resolveHostLayout(CHECKOUT_FIXTURE_SCENARIO), true)).toBe(false);
  });
});

describe("where the bundles are served", () => {
  it("is the checkout folder for checkout pages and the customer account folder for the rest", () => {
    expect(readBundleUrl(resolveHostLayout(CHECKOUT_FIXTURE_SCENARIO), "demo")).toBe("/gallery-checkout/demo/");
    expect(readBundleUrl(resolveHostLayout(THANK_YOU_FIXTURE_SCENARIO), "demo")).toBe("/gallery-checkout/demo/");
    expect(readBundleUrl(resolveHostLayout(ACCOUNT_PAGE_FIXTURE_SCENARIO), "demo")).toBe("/gallery-customer-account/demo/");
  });
});
