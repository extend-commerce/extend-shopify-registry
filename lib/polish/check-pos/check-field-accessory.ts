import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";
import { type JsxTag } from "./scan-jsx-tags";
import { ACCESSORY_SLOT, findSlotChildren } from "./slot-children";

const ACCESSORY_TAGS = ["s-button", "s-clickable"];

function isTextOnlyAction(tag: JsxTag): boolean {
  return ACCESSORY_TAGS.includes(tag.name) && tag.children.length === 0;
}

function toFlag(tag: JsxTag, message: string): PosRawFlag {
  return {
    ruleId: "POS-FRM-14",
    offset: tag.offset,
    found: describeTag(tag),
    message,
    fixHint: "Keep one s-button or s-clickable with text only in slot=\"accessory\", and move anything else out of the field.",
  };
}

export const checkFieldAccessory: PosCheck = {
  ruleId: "POS-FRM-14",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => tag.name === "s-text-field")
      .flatMap((field) =>
        findSlotChildren(field, ACCESSORY_SLOT).flatMap((accessory, index): PosRawFlag[] => {
          if (!isTextOnlyAction(accessory)) {
            return [toFlag(accessory, "The accessory slot of an s-text-field takes an s-button or s-clickable that holds text only.")];
          }
          return index === 0 ? [] : [toFlag(accessory, "The accessory slot of an s-text-field takes one element. This is another one.")];
        }),
      ),
};
