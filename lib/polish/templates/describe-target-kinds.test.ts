import { describe, expect, it } from "vitest";

import { type TemplateEntry } from "./catalogue";
import { describeTargetKinds } from "./describe-target-kinds";
import { POS_SMART_GRID_TILE_TEMPLATE } from "./pos-smart-grid-tile-template";

function withTargets(...targets: string[]): TemplateEntry {
  const details = POS_SMART_GRID_TILE_TEMPLATE.pos;
  if (!details) throw new Error("The smart grid tile template has no POS details");
  return { ...POS_SMART_GRID_TILE_TEMPLATE, pos: { ...details, targets: targets.map((target) => ({ target, file: `${target}.tsx` })) } };
}

describe("describeTargetKinds", () => {
  it("names a tile and its modal", () => {
    expect(describeTargetKinds(POS_SMART_GRID_TILE_TEMPLATE)).toBe("Tile and modal");
  });

  it("names a single kind once, in sentence case", () => {
    expect(describeTargetKinds(withTargets("pos.customer-details.block.render"))).toBe("Block");
  });

  it("names a menu item with a space, and lists three kinds with commas", () => {
    expect(
      describeTargetKinds(withTargets("pos.customer-details.action.menu-item.render", "pos.customer-details.action.render", "pos.customer-details.block.render")),
    ).toBe("Menu item, modal and block");
  });

  it("refuses a target Polish does not know", () => {
    expect(() => describeTargetKinds(withTargets("pos.nowhere.render"))).toThrow("pos.nowhere.render");
  });
});
