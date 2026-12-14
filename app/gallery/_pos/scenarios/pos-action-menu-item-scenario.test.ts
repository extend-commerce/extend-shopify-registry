import { describe, expect, it } from "vitest";

import { readPosDetails } from "@/lib/polish/templates/catalogue";
import { POS_ACTION_MENU_ITEM_TEMPLATE } from "@/lib/polish/templates/pos-action-menu-item-template";

import { resolveHostLayout } from "../runtime/host-layout";
import { resolveScenarioRun } from "./pos-scenario";
import { POS_ACTION_MENU_ITEM_SCENARIO } from "./pos-action-menu-item-scenario";

const STATE_KEYS = ["menu-item", "loading", "ready", "saving", "done", "failed", "denied", "changed", "load-failed", "offline", "worst-case", "worst-case-menu-item"];
const MODAL_STATE_KEYS = STATE_KEYS.filter((key) => key !== "menu-item" && key !== "worst-case-menu-item");

function runOf(stateKey: string) {
  return resolveScenarioRun(POS_ACTION_MENU_ITEM_SCENARIO, stateKey, "ipad");
}

describe("the pos-action-menu-item scenario", () => {
  it("runs the catalogue's own targets, from the files its registry item ships", () => {
    const { targets } = readPosDetails(POS_ACTION_MENU_ITEM_TEMPLATE);

    expect(POS_ACTION_MENU_ITEM_SCENARIO.targets).toEqual(
      targets.map(({ target, file }) => ({ target, module: file.slice(file.lastIndexOf("/") + 1).replace(/\.tsx$/, "") })),
    );
  });

  it("draws the menu item on a detail screen and opens the modal from it", () => {
    const layout = resolveHostLayout(POS_ACTION_MENU_ITEM_SCENARIO);

    expect(layout.backdrop).toBe("detail-screen");
    expect(layout.entryPlacement).toBe("menu-item");
    expect(layout.modalTarget?.target).toBe("pos.customer-details.action.render");
  });

  it("has a state for each way the menu item and modal can look", () => {
    expect(POS_ACTION_MENU_ITEM_SCENARIO.states.map((state) => state.key)).toEqual(STATE_KEYS);
  });

  it("opens the modal as the page loads in every state except the two that show the menu item", () => {
    const openStates = POS_ACTION_MENU_ITEM_SCENARIO.states.filter((state) => state.overrides.isModalOpen).map((state) => state.key);

    expect(openStates).toEqual(MODAL_STATE_KEYS);
  });

  it("gives the customer's id to the modal, as the customer API does", () => {
    expect(runOf("ready").standIn.context.customer).toEqual({ id: 1001 });
  });

  it("holds the load query in the loading state and only slows the save in the saving state", () => {
    expect(runOf("loading").fetch.graphql.LoyaltyTier?.delayMs).toBeGreaterThan(60_000);
    expect(runOf("saving").fetch.graphql.SetLoyaltyTier?.delayMs).toBe(4000);
    expect(runOf("saving").fetch.graphql.LoyaltyTier?.delayMs).toBeUndefined();
  });

  it("answers the save with userErrors in the failed state and with GraphQL errors in the denied state", () => {
    expect(JSON.stringify(runOf("failed").fetch.graphql.SetLoyaltyTier)).toContain('"userErrors":[{');
    expect(runOf("denied").fetch.graphql.SetLoyaltyTier).toHaveProperty("errors");
  });

  it("fails every request in the load-failed state and turns the fetch stand-in offline in the offline state", () => {
    expect(runOf("load-failed").fetch.failureMessage).toBeTruthy();
    expect(runOf("offline").standIn.connectivity).toBe("Disconnected");
    expect(runOf("offline").fetch.isOffline).toBe(true);
  });

  it("gives the worst case a very long name, a tier the template does not know and the longest translations", () => {
    const { standIn, fetch } = runOf("worst-case");
    const customer = JSON.stringify(fetch.graphql.LoyaltyTier);

    expect(customer.length).toBeGreaterThan(120);
    expect(customer).toContain("founding-member-lifetime-legacy-tier");
    expect(String(standIn.translations.menu_item_label).length).toBeGreaterThan(60);
  });
});
