import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";
import { findAttribute, readAttributeString, type JsxTag } from "./scan-jsx-tags";

const OPENER_TAGS = ["s-button", "s-clickable", "s-link"];

function isOpener(tag: JsxTag): boolean {
  return OPENER_TAGS.includes(tag.name);
}

/**
 * Reads the modals with a literal `id` and the `commandFor` of every button, clickable and link.
 * When one of them cannot be read (a variable, or spread props), the check stays silent.
 */
export const checkModalCommand: PosCheck = {
  ruleId: "POS-ACT-08",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] => {
    const openers = tags.filter(isOpener);
    const referencedIds = openers.flatMap((opener) => readAttributeString(opener, "commandFor") ?? []);
    const hasUnreadableOpener = openers.some(
      (opener) => opener.hasSpread || (findAttribute(opener, "commandFor") !== undefined && readAttributeString(opener, "commandFor") === null),
    );
    if (hasUnreadableOpener) return [];
    return tags
      .filter((tag) => tag.name === "s-modal")
      .flatMap((modal) => {
        const modalId = readAttributeString(modal, "id");
        if (modalId === null || modalId === "" || referencedIds.includes(modalId)) return [];
        return [
          {
            ruleId: "POS-ACT-08",
            offset: modal.offset,
            found: `${describeTag(modal)} id="${modalId}"`,
            message: "No button, clickable or link in this file opens this modal with commandFor.",
            fixHint: `Add command="--show" and commandFor="${modalId}" to the button that opens it.`,
          },
        ];
      });
  },
};
