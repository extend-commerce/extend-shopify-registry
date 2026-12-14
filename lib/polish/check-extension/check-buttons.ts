import { readAttributeString, type JsxTag } from "../check-jsx/scan-jsx-tags";
import { BOTH_SURFACES, createFlag, escapeRegExp, hasAncestor, hasAttribute, type ExtensionCheck, type ExtensionRawFlag } from "./extension-check";

const BARE_LABELS = new Set(["ok", "submit", "yes", "click here"]);
const NAMED_HANDLER = /^\{\s*([A-Za-z_$][\w$]*)\s*\}$/;

function literalText(tag: JsxTag): string {
  return tag.textParts.map((part) => part.text).join(" ").trim();
}

export const checkButtonLabel: ExtensionCheck = {
  ruleId: "EXT-CMP-02",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) =>
    tags
      .filter((tag) => tag.name === "s-button")
      .flatMap((tag) => {
        const label = readAttributeString(tag, "accessibilityLabel") ?? literalText(tag);
        if (!BARE_LABELS.has(label.toLowerCase())) return [];
        return [createFlag("EXT-CMP-02", tag.offset, label, "Button text names the action. OK, Submit, Yes and Click here do not.", "Name the action, for example Save note.")];
      }),
};

function isAsyncHandler(valueText: string, source: string): boolean {
  if (/^\{\s*async\b/.test(valueText)) return true;
  const name = NAMED_HANDLER.exec(valueText)?.[1];
  if (name === undefined) return false;
  return new RegExp(String.raw`(?:async\s+function\s+${escapeRegExp(name)}\b|\b${escapeRegExp(name)}\s*=\s*(?:useCallback\(\s*)?async\b)`).test(source);
}

/** A spread may carry loading, so a button that spreads props passes. */
export const checkAsyncButtonLoading: ExtensionCheck = {
  ruleId: "EXT-CMP-03",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ source, tags }) =>
    tags
      .filter((tag) => tag.name === "s-button" && !hasAttribute(tag, "loading") && !tag.hasSpread)
      .flatMap((tag): ExtensionRawFlag[] => {
        const handler = tag.attributes.find((attribute) => attribute.name === "onClick");
        if (!handler?.valueText || !isAsyncHandler(handler.valueText, source)) return [];
        return [createFlag("EXT-CMP-03", handler.offset, "onClick", "A button whose handler does async work sets loading while that work runs.", "Set loading while the handler is running.")];
      }),
};

function checkNested(tags: readonly JsxTag[], ancestor: string, names: readonly string[], ruleId: string, message: string): ExtensionRawFlag[] {
  return tags
    .filter((tag) => names.includes(tag.name) && hasAncestor(tag, ancestor))
    .map((tag) => createFlag(ruleId, tag.offset, `<${tag.name}>`, message, "Move it out so the two controls are not nested."));
}

export const checkInteractiveInClickable: ExtensionCheck = {
  ruleId: "EXT-CMP-06",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) => checkNested(tags, "s-clickable", ["s-button", "s-link", "s-clickable"], "EXT-CMP-06", "Do not put a button or a link inside s-clickable."),
};

export const checkModalInModal: ExtensionCheck = {
  ruleId: "EXT-CMP-07",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) => checkNested(tags, "s-modal", ["s-modal"], "EXT-CMP-07", "Do not open a modal from inside a modal."),
};

export const checkScrollBoxInScrollBox: ExtensionCheck = {
  ruleId: "EXT-CMP-08",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) => checkNested(tags, "s-scroll-box", ["s-scroll-box"], "EXT-CMP-08", "Do not put a scroll box inside a scroll box."),
};
