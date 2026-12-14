import { describe, expect, it } from "vitest";

import { readPosDetails } from "@/lib/polish/templates/catalogue";
import { POS_SMART_GRID_TILE_TEMPLATE } from "@/lib/polish/templates/pos-smart-grid-tile-template";

import { findScenarioState, resolveScenarioRun } from "./pos-scenario";
import { POS_SMART_GRID_TILE_SCENARIO } from "./pos-smart-grid-tile-scenario";

const STATE_KEYS = ["ready", "disabled", "item-count", "modal-open", "applying", "applied", "failed", "worst-case"];

describe("the pos-smart-grid-tile scenario", () => {
  it("runs the catalogue's own targets, from the files its registry item ships", () => {
    const { targets } = readPosDetails(POS_SMART_GRID_TILE_TEMPLATE);

    expect(POS_SMART_GRID_TILE_SCENARIO.targets).toEqual(
      targets.map(({ target, file }) => ({ target, module: file.slice(file.lastIndexOf("/") + 1).replace(/\.tsx$/, "") })),
    );
  });

  it("has a state for each way the tile and modal can look", () => {
    expect(POS_SMART_GRID_TILE_SCENARIO.states.map((state) => state.key)).toEqual(STATE_KEYS);
  });

  it("opens the modal as the page loads in the modal states, and in no other", () => {
    const openStates = POS_SMART_GRID_TILE_SCENARIO.states.filter((state) => state.overrides.isModalOpen).map((state) => state.key);

    expect(openStates).toEqual(["modal-open", "applying", "applied", "failed"]);
  });

  it("starts the applied state with the loyalty discount already on the cart, under the name the template looks for", () => {
    const { cart } = resolveScenarioRun(POS_SMART_GRID_TILE_SCENARIO, "applied", "ipad").standIn;

    expect(cart.cartDiscounts?.map((discount) => discount.discountDescription)).toEqual(["Loyalty discount"]);
  });

  it("slows the cart in the applying state and fails it in the failed state", () => {
    expect(resolveScenarioRun(POS_SMART_GRID_TILE_SCENARIO, "applying", "ipad").standIn.cartCalls).toEqual({ delayMs: 4000 });
    expect(resolveScenarioRun(POS_SMART_GRID_TILE_SCENARIO, "failed", "ipad").standIn.cartCalls?.failureMessage).toBeTruthy();
  });

  it("gives the worst case a long heading and a cart of 120 lines", () => {
    const { standIn } = resolveScenarioRun(POS_SMART_GRID_TILE_SCENARIO, "worst-case", "iphone");
    const tileHeading = standIn.translations.tile_heading;

    expect(typeof tileHeading === "string" && tileHeading.length > 60).toBe(true);
    expect(standIn.cart.lineItems).toHaveLength(120);
  });

  it("falls back to the ready state for a key it does not know", () => {
    expect(findScenarioState(POS_SMART_GRID_TILE_SCENARIO, "nope").key).toBe("ready");
  });
});
