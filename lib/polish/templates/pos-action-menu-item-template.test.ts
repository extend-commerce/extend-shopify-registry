import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { findPosTarget } from "../check-pos/pos-targets";
import { readPosDetails } from "./catalogue";
import { POS_ACTION_MENU_ITEM_TEMPLATE, SCREEN_TARGETS } from "./pos-action-menu-item-template";

const PACKAGE_TARGET_TYPES = fileURLToPath(
  new URL("../../../node_modules/@shopify/ui-extensions/build/ts/surfaces/point-of-sale/extension-targets.d.ts", import.meta.url),
);
const PACKAGE_TARGETS = new Set([...readFileSync(PACKAGE_TARGET_TYPES, "utf8").matchAll(/^\s+'(pos\.[^']+)':\s+(?:Render|Runnable)Extension/gm)].map((match) => match[1]));

describe("the per-screen table of the pos-action-menu-item template", () => {
  it("lists the seven screens that take an action menu item", () => {
    expect(SCREEN_TARGETS.map((entry) => entry.screen)).toEqual([
      "Customer details",
      "Cart line item",
      "Draft order details",
      "Order details",
      "Product details",
      "Post-purchase",
      "Register details",
    ]);
  });

  it("names a menu item target and a modal target that exist in pos-targets.ts, each of the right kind", () => {
    for (const { menuItemTarget, modalTarget } of SCREEN_TARGETS) {
      expect(findPosTarget(menuItemTarget)?.kind).toBe("menu-item");
      expect(findPosTarget(modalTarget)?.kind).toBe("modal");
    }
  });

  it("names only targets that @shopify/ui-extensions declares", () => {
    expect(PACKAGE_TARGETS.size).toBeGreaterThan(20);
    const missing = SCREEN_TARGETS.flatMap((entry) => [entry.menuItemTarget, entry.modalTarget]).filter((target) => !PACKAGE_TARGETS.has(target));

    expect(missing).toEqual([]);
  });

  it("pairs each menu item with the modal of the same screen", () => {
    for (const { menuItemTarget, modalTarget } of SCREEN_TARGETS) {
      expect(menuItemTarget.replace(/\.menu-item\.render$/, ".render")).toBe(modalTarget);
    }
  });

  it("starts with the screen the template ships for", () => {
    const [shipped] = SCREEN_TARGETS;

    expect(readPosDetails(POS_ACTION_MENU_ITEM_TEMPLATE).targets.map(({ target }) => target)).toEqual([shipped?.menuItemTarget, shipped?.modalTarget]);
  });

  it("shows up in the template's notes, one note for each screen", () => {
    const notes = POS_ACTION_MENU_ITEM_TEMPLATE.notes;

    for (const { screen, menuItemTarget, modalTarget } of SCREEN_TARGETS) {
      expect(notes.filter((note) => note.startsWith(`${screen}: menu item ${menuItemTarget}, modal ${modalTarget}.`))).toHaveLength(1);
    }
  });
});
