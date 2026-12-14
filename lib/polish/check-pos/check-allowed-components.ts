import { findDisallowedTags } from "../check-jsx/find-disallowed-tags";
import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";
import { getAllowedTags, isPosTag, isTagAllowed, type PosTarget, type PosTargetKind } from "./pos-targets";

const TARGET_KIND_LABELS: Record<PosTargetKind, string> = {
  tile: "a tile target",
  "menu-item": "a menu item target",
  block: "a block target",
  modal: "a modal target",
  background: "the background target",
};

function describeAllowed(kind: PosTargetKind): string {
  const allowedTags = getAllowedTags(kind);
  if (allowedTags.length === 0) return "The background target renders no UI, so it allows no component.";
  if (kind === "modal") return "Modal targets allow every POS component except s-tile and s-qr-code.";
  return `Use only: ${allowedTags.join(", ")}.`;
}

export const checkAllowedComponents: PosCheck = {
  ruleId: "POS-TGT-01",
  needsTarget: true,
  run: ({ tags }, target: PosTarget): PosRawFlag[] =>
    findDisallowedTags(tags, (tagName) => isTagAllowed(target.kind, tagName)).map((tag) => ({
      ruleId: "POS-TGT-01",
      offset: tag.offset,
      found: describeTag(tag),
      message: isPosTag(tag.name)
        ? `${tag.name} is not allowed on ${target.name}, which is ${TARGET_KIND_LABELS[target.kind]}.`
        : `${tag.name} is not one of the 40 POS components.`,
      fixHint: isPosTag(tag.name)
        ? describeAllowed(target.kind)
        : "Check the spelling, and run the Shopify Dev MCP's validate for this target.",
    })),
};
