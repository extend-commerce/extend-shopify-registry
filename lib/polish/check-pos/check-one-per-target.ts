import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";
import { type JsxTag } from "./scan-jsx-tags";

// Two tags of one name written side by side under one parent show together. Tags written inside a
// `{...}` expression are left out, because `{ready ? <s-tile /> : <s-tile />}` shows only one of them.
function findExtraSiblings(tags: JsxTag[], tagName: string): JsxTag[] {
  const seenParents = new Set<JsxTag>();
  const extraTags: JsxTag[] = [];
  for (const tag of tags) {
    if (tag.name !== tagName || tag.isInExpression || tag.parent === null) continue;
    if (seenParents.has(tag.parent)) extraTags.push(tag);
    seenParents.add(tag.parent);
  }
  return extraTags;
}

function toFlags(ruleId: string, extraTags: JsxTag[], message: string, fixHint: string): PosRawFlag[] {
  return extraTags.map((tag) => ({ ruleId, offset: tag.offset, found: describeTag(tag), message, fixHint }));
}

export const checkOneTile: PosCheck = {
  ruleId: "POS-TGT-02",
  needsTarget: true,
  run: ({ tags }, target) => {
    if (target.kind !== "tile") return [];
    return toFlags(
      "POS-TGT-02",
      findExtraSiblings(tags, "s-tile"),
      "An extension shows one tile on the POS home screen. This is a second s-tile next to another.",
      "Render one s-tile. Put the other actions in the modal the tile opens.",
    );
  },
};

export const checkOneMenuItemButton: PosCheck = {
  ruleId: "POS-TGT-03",
  needsTarget: true,
  run: ({ tags }, target) => {
    if (target.kind !== "menu-item") return [];
    return toFlags(
      "POS-TGT-03",
      findExtraSiblings(tags, "s-button"),
      "A menu item target shows one s-button. This is a second s-button next to another.",
      "Render one s-button. Put the other actions in the modal the menu item opens.",
    );
  },
};
