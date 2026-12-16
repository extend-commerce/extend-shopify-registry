import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { KNOWN_POS_TARGETS } from "@/app/gallery/_pos/known-package-surface";

import { checkPosDesign } from "../check-pos/check-pos-design";
import { findPosTarget, POS_TARGET_NAMES } from "../check-pos/pos-targets";
import { readPosDetails } from "./catalogue";
import { DETAIL_BLOCK_SCREENS, POS_DETAIL_BLOCK_TEMPLATE } from "./pos-detail-block-template";

const BLOCK_SOURCE = readFileSync(path.join(process.cwd(), "registry/extend-shopify/pos/pos-detail-block/src/Block.tsx"), "utf8");
const BLOCK_TARGET = "pos.customer-details.block.render";
const PACKAGE_TARGETS_SOURCE = readFileSync(
  path.join(process.cwd(), "node_modules/@shopify/ui-extensions/src/surfaces/point-of-sale/extension-targets.ts"),
  "utf8",
);

/** The part of the package's target declaration between the target's name and the end of its generic arguments. */
function readTargetDeclaration(target: string): string {
  const start = PACKAGE_TARGETS_SOURCE.indexOf(`  '${target}': RenderExtension<`);
  if (start === -1) return "";
  return PACKAGE_TARGETS_SOURCE.slice(start, PACKAGE_TARGETS_SOURCE.indexOf(">;", start));
}

function addBeforeBlockEnds(code: string, markup: string): string {
  return code.replace("</s-pos-block>", `${markup}\n    </s-pos-block>`);
}

describe("the per-screen table of the detail block", () => {
  const blockTargets = POS_TARGET_NAMES.filter((name) => findPosTarget(name)?.kind === "block");

  it("names only targets that Polish and the installed package know, and every one is a block target", () => {
    const targets = DETAIL_BLOCK_SCREENS.map((screen) => screen.target);

    expect(targets.filter((target) => findPosTarget(target)?.kind !== "block")).toEqual([]);
    expect(targets.filter((target) => !KNOWN_POS_TARGETS.includes(target))).toEqual([]);
  });

  it("has one row for each block target Polish knows, so a new block target cannot be left out", () => {
    expect(DETAIL_BLOCK_SCREENS.map((screen) => screen.target).sort()).toEqual([...blockTargets].sort());
  });

  it.each(DETAIL_BLOCK_SCREENS.map((screen) => [screen.target, screen] as const))("%s gets %s's context API in the package types", (_target, screen) => {
    const declaration = readTargetDeclaration(screen.target);

    expect(declaration).toContain("BlockExtensionComponents");
    expect(declaration).toContain(screen.contextApi);
  });

  it("is in the notes, one line for each screen", () => {
    for (const screen of DETAIL_BLOCK_SCREENS) {
      expect(POS_DETAIL_BLOCK_TEMPLATE.notes.filter((note) => note.includes(screen.target) && note.includes(screen.member))).toHaveLength(1);
    }
  });

  it("covers the target the template ships for", () => {
    expect(readPosDetails(POS_DETAIL_BLOCK_TEMPLATE).targets.map((entry) => entry.target)).toEqual([BLOCK_TARGET]);
    expect(DETAIL_BLOCK_SCREENS.map((screen) => screen.target)).toContain(BLOCK_TARGET);
  });
});

describe("the 14-component rule on the detail block", () => {
  it("passes for the block as shipped", () => {
    const flagged = checkPosDesign({ code: BLOCK_SOURCE, target: BLOCK_TARGET, language: "tsx" }).flags.map((flag) => flag.ruleId);

    expect(flagged).not.toContain("POS-TGT-01");
  });

  it.each(["s-spinner", "s-banner", "s-empty-state", "s-pos-list", "s-text-field"])("fails when %s is added to the block", (tag) => {
    const code = addBeforeBlockEnds(BLOCK_SOURCE, `<${tag} />`);

    const flags = checkPosDesign({ code, target: BLOCK_TARGET, language: "tsx" }).flags.filter((flag) => flag.ruleId === "POS-TGT-01");

    expect(flags.map((flag) => flag.found)).toEqual([expect.stringContaining(tag)]);
  });
});
