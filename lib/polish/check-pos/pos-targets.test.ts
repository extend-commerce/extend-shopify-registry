import { describe, expect, it } from "vitest";

import {
  findPosTarget,
  getAllowedTags,
  isPosTag,
  isTagAllowed,
  POS_TAGS,
  POS_TARGET_NAMES,
} from "./pos-targets";

describe("the POS targets", () => {
  it("know 23 targets and 40 tags", () => {
    expect(POS_TARGET_NAMES).toHaveLength(23);
    expect(POS_TAGS).toHaveLength(40);
    expect(new Set(POS_TARGET_NAMES).size).toBe(23);
  });

  it.each([
    ["pos.home.tile.render", "tile"],
    ["pos.home.modal.render", "modal"],
    ["pos.customer-details.action.menu-item.render", "menu-item"],
    ["pos.order-details.action.render", "modal"],
    ["pos.purchase.post.block.render", "block"],
    ["pos.app.ready.data", "background"],
  ])("tell that %s is a %s target", (name, kind) => {
    expect(findPosTarget(name)).toEqual({ name, kind });
  });

  it("have no block on the cart line item screen", () => {
    expect(findPosTarget("pos.cart.line-item-details.block.render")).toBeNull();
  });

  it("do not know a name that is not a target", () => {
    expect(findPosTarget("pos.home.tile")).toBeNull();
    expect(findPosTarget("admin.product-details.block.render")).toBeNull();
    expect(findPosTarget("constructor")).toBeNull();
  });

  it("allow the tile on a tile target and the button on a menu item target, and nothing else", () => {
    expect(getAllowedTags("tile")).toEqual(["s-tile"]);
    expect(getAllowedTags("menu-item")).toEqual(["s-button"]);
    expect(getAllowedTags("background")).toEqual([]);
  });

  it("allow exactly the 14 documented components on a block target", () => {
    expect(getAllowedTags("block")).toHaveLength(14);
    expect(isTagAllowed("block", "s-pos-block")).toBe(true);
    expect(isTagAllowed("block", "s-spinner")).toBe(false);
    expect(isTagAllowed("block", "s-scroll-box")).toBe(false);
  });

  it("allow every tag but the tile and the receipt QR code on a modal target", () => {
    expect(getAllowedTags("modal")).toHaveLength(38);
    expect(isTagAllowed("modal", "s-tile")).toBe(false);
    expect(isTagAllowed("modal", "s-page")).toBe(true);
  });

  it("only allow tags that are POS tags", () => {
    for (const kind of ["tile", "menu-item", "block", "modal", "background"] as const) {
      expect(getAllowedTags(kind).every(isPosTag)).toBe(true);
    }
  });
});
