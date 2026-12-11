import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";
import { type JsxTag } from "./scan-jsx-tags";
import { findExtraSlotChildren, SECONDARY_ACTIONS_SLOT } from "./slot-children";

const INLINE_ONLY_TAGS = ["s-icon", "s-badge"];

export const checkBlockSecondaryAction: PosCheck = {
  ruleId: "POS-BLK-02",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    findExtraSlotChildren(tags, "s-pos-block", SECONDARY_ACTIONS_SLOT).map((tag) => ({
      ruleId: "POS-BLK-02",
      offset: tag.offset,
      found: describeTag(tag),
      message: `An s-pos-block takes one element in its ${SECONDARY_ACTIONS_SLOT} slot. This is another one.`,
      fixHint: "Keep the most useful action in the slot. Move the rest into a modal the block opens.",
    })),
};

function isInside(tag: JsxTag, ancestorName: string): boolean {
  for (let ancestor = tag.parent; ancestor !== null; ancestor = ancestor.parent) {
    if (ancestor.name === ancestorName) return true;
  }
  return false;
}

export const checkIconInText: PosCheck = {
  ruleId: "POS-BLK-15",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => INLINE_ONLY_TAGS.includes(tag.name) && isInside(tag, "s-text"))
      .map((tag) => ({
        ruleId: "POS-BLK-15",
        offset: tag.offset,
        found: `${describeTag(tag)} inside <s-text>`,
        message: `An ${tag.name} cannot sit inside an s-text.`,
        fixHint: 'Put the icon or badge and the text side by side in an s-stack with direction="inline" and alignItems="center".',
      })),
};
