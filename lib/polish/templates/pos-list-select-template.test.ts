import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { findPosTarget } from "../check-pos/pos-targets";
import { readPosDetails } from "./catalogue";
import { LIST_MODAL_TARGETS, POS_LIST_SELECT_TEMPLATE } from "./pos-list-select-template";

const PACKAGE_TARGET_TYPES = fileURLToPath(
  new URL("../../../node_modules/@shopify/ui-extensions/build/ts/surfaces/point-of-sale/extension-targets.d.ts", import.meta.url),
);
const PACKAGE_TARGETS = new Set([...readFileSync(PACKAGE_TARGET_TYPES, "utf8").matchAll(/^\s+'(pos\.[^']+)':\s+(?:Render|Runnable)Extension/gm)].map((match) => match[1]));

describe("the pos-list-select template", () => {
  it("raises the minimum POS version to the one that ships s-pos-list", () => {
    expect(readPosDetails(POS_LIST_SELECT_TEMPLATE).minimumPosVersion).toBe("11.17.0");
  });

  it("ships for the first modal target of the list of targets that take s-pos-list", () => {
    expect(readPosDetails(POS_LIST_SELECT_TEMPLATE).targets.map(({ target }) => target)).toEqual([LIST_MODAL_TARGETS[0]]);
  });

  it("names only modal targets that exist in pos-targets.ts and in @shopify/ui-extensions", () => {
    expect(PACKAGE_TARGETS.size).toBeGreaterThan(20);
    for (const target of LIST_MODAL_TARGETS) {
      expect(findPosTarget(target)?.kind, target).toBe("modal");
      expect(PACKAGE_TARGETS.has(target), target).toBe(true);
    }
  });

  it("lists every target of the modal list in a note", () => {
    const note = POS_LIST_SELECT_TEMPLATE.notes.find((candidate) => candidate.includes("is also allowed on the other modal targets"));

    for (const target of LIST_MODAL_TARGETS) expect(note, target).toContain(target);
  });

  it("names the access scope that the Direct API calls need", () => {
    expect(POS_LIST_SELECT_TEMPLATE.notes.some((note) => note.includes("read_products"))).toBe(true);
  });
});
