import { describe, expect, it } from "vitest";

import { readPosDetails } from "@/lib/polish/templates/catalogue";
import { POS_CART_LINE_ACTION_TEMPLATE } from "@/lib/polish/templates/pos-cart-line-action-template";

import { resolveHostLayout } from "../runtime/host-layout";
import { POS_CART_LINE_ACTION_SCENARIO } from "./pos-cart-line-action-scenario";
import { resolveScenarioRun } from "./pos-scenario";

const STATE_KEYS = ["menu-item", "ready", "existing-discount", "invalid", "applying", "applied", "failed", "reason-failed", "timed-out", "ineligible", "offline", "worst-case", "worst-case-menu-item"];

function runOf(stateKey: string) {
  return resolveScenarioRun(POS_CART_LINE_ACTION_SCENARIO, stateKey, "ipad");
}

describe("the pos-cart-line-action scenario", () => {
  it("runs the catalogue's own targets, from the files its registry item ships", () => {
    const { targets } = readPosDetails(POS_CART_LINE_ACTION_TEMPLATE);

    expect(POS_CART_LINE_ACTION_SCENARIO.targets).toEqual(targets.map(({ target, file }) => ({ target, module: file.slice(file.lastIndexOf("/") + 1).replace(/\.tsx$/, "") })));
  });

  it("draws the menu item on the cart line screen and opens the modal from it", () => {
    const layout = resolveHostLayout(POS_CART_LINE_ACTION_SCENARIO);

    expect(layout).toMatchObject({ backdrop: "detail-screen", entryPlacement: "menu-item", detailKind: "cart-line" });
    expect(layout.modalTarget?.target).toBe("pos.cart.line-item-details.action.render");
  });

  it("has a state for each way the menu item and modal can look", () => {
    expect(POS_CART_LINE_ACTION_SCENARIO.states.map((state) => state.key)).toEqual(STATE_KEYS);
  });

  it("opens the modal in every state except the two that show the menu item", () => {
    const openStates = POS_CART_LINE_ACTION_SCENARIO.states.filter((state) => state.overrides.isModalOpen).map((state) => state.key);

    expect(openStates).toEqual(STATE_KEYS.filter((key) => key !== "menu-item" && key !== "worst-case-menu-item"));
  });

  it("gives the open line to the modal, and a gift card to the state that cannot discount it", () => {
    expect(runOf("ready").standIn.context.cartLineItem).toMatchObject({ title: "Blue sweater, large", price: 48, isGiftCard: false });
    expect(runOf("ineligible").standIn.context.cartLineItem).toMatchObject({ isGiftCard: true });
    expect(runOf("existing-discount").standIn.cart.lineItems?.[0]?.discounts).toMatchObject([{ type: "Percentage", amount: 10 }]);
  });

  it("slows every cart call while applying, fails the discount, and fails only the reason", () => {
    expect(runOf("applying").standIn.cartCalls).toEqual({ delayMs: 4000 });
    expect(runOf("failed").standIn.cartCalls?.failureMessage).toBeTruthy();
    expect(runOf("reason-failed").standIn.cartCalls?.methodFailures).toEqual({ addLineItemProperties: "The line properties didn’t save" });
    expect(runOf("timed-out").standIn.cartCalls?.delayMs).toBeGreaterThan(10_000);
  });

  it("turns the fetch stand-in offline in the offline state", () => {
    expect(runOf("offline").standIn.connectivity).toBe("Disconnected");
    expect(runOf("offline").fetch.isOffline).toBe(true);
  });

  it("gives the worst case a long title and the longest translations", () => {
    const title = runOf("worst-case").standIn.context.cartLineItem?.title ?? "";

    expect(title.length).toBeGreaterThan(120);
    expect(String(runOf("worst-case").standIn.translations.menu_item_label).length).toBeGreaterThan(60);
  });
});
