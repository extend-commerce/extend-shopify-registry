import { describe, expect, it } from "vitest";

import type { PosScenario } from "../scenarios/pos-scenario";
import { resolveHostLayout } from "./host-layout";

function createScenario(...targets: string[]): PosScenario {
  return {
    name: "sample",
    targets: targets.map((target, index) => ({ target, module: `File${index}` })),
    base: { connectivity: "Connected", cart: {}, catalogue: {}, context: {}, translations: {}, session: {} },
    graphql: {},
    states: [{ key: "ready", label: "Ready", overrides: {} }],
  };
}

describe("resolveHostLayout", () => {
  it("puts a home tile on the home grid, with the home modal as its sheet", () => {
    const layout = resolveHostLayout(createScenario("pos.home.tile.render", "pos.home.modal.render"));
    expect(layout).toMatchObject({ backdrop: "home-grid", entryPlacement: "tile", isSheetOpenAtStart: false });
    expect(layout.modalTarget?.target).toBe("pos.home.modal.render");
  });

  it("puts a menu item on a detail screen, with the action modal as its sheet", () => {
    const layout = resolveHostLayout(createScenario("pos.customer-details.action.menu-item.render", "pos.customer-details.action.render"));
    expect(layout).toMatchObject({ backdrop: "detail-screen", entryPlacement: "menu-item" });
    expect(layout.modalTarget?.target).toBe("pos.customer-details.action.render");
  });

  it("puts a block on a detail screen and has no sheet when the scenario has no modal", () => {
    expect(resolveHostLayout(createScenario("pos.customer-details.block.render"))).toMatchObject({ backdrop: "detail-screen", entryPlacement: "block", modalTarget: null });
  });

  it("puts a post-purchase block and menu item on the post-purchase screen", () => {
    expect(resolveHostLayout(createScenario("pos.purchase.post.block.render"))).toMatchObject({ backdrop: "post-purchase-screen", entryPlacement: "block" });
    expect(resolveHostLayout(createScenario("pos.purchase.post.action.menu-item.render", "pos.purchase.post.action.render"))).toMatchObject({ backdrop: "post-purchase-screen", entryPlacement: "menu-item" });
  });

  it("puts a cart line menu item on a detail screen drawn as the cart line", () => {
    expect(resolveHostLayout(createScenario("pos.cart.line-item-details.action.menu-item.render"))).toMatchObject({ backdrop: "detail-screen", entryPlacement: "menu-item", detailKind: "cart-line" });
  });

  it("puts an order menu item on a detail screen drawn as the order", () => {
    expect(resolveHostLayout(createScenario("pos.order-details.action.menu-item.render"))).toMatchObject({ backdrop: "detail-screen", entryPlacement: "menu-item", detailKind: "order" });
  });

  it("opens the sheet at once when the entry is a modal", () => {
    expect(resolveHostLayout(createScenario("pos.home.modal.render"))).toMatchObject({ backdrop: "home-grid", entryPlacement: "modal", isSheetOpenAtStart: true });
  });

  it("refuses a target the preview does not know and a target that draws nothing", () => {
    expect(() => resolveHostLayout(createScenario("pos.nowhere.render"))).toThrow("not a POS target");
    expect(() => resolveHostLayout(createScenario("pos.app.ready.data"))).toThrow("draws nothing");
  });
});
