import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";
import { findAttribute, readAttributeString, type JsxTag } from "./scan-jsx-tags";

function toFlag(ruleId: string, tag: JsxTag, message: string, fixHint: string): PosRawFlag {
  return { ruleId, offset: tag.offset, found: describeTag(tag), message, fixHint };
}

// The siblings of a root tag are the other root tags.
function readSiblings(tag: JsxTag, tags: JsxTag[]): JsxTag[] {
  const family = tag.parent === null ? tags.filter((other) => other.parent === null) : tag.parent.children;
  return family.filter((sibling) => sibling !== tag);
}

export const checkSpinnerLabel: PosCheck = {
  ruleId: "POS-ACC-01",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => tag.name === "s-spinner" && !tag.hasSpread && findAttribute(tag, "accessibilityLabel") === undefined)
      .filter((tag) => !readSiblings(tag, tags).some((sibling) => sibling.name === "s-text"))
      .map((tag) =>
        toFlag(
          "POS-ACC-01",
          tag,
          "This s-spinner has no accessibilityLabel and no s-text beside it, so a screen reader cannot say what is loading.",
          'Add accessibilityLabel={shopify.i18n.translate("loading-customer")}, or put an s-text that names the work next to it.',
        ),
      ),
};

export const checkSwitchLabel: PosCheck = {
  ruleId: "POS-ACC-02",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => tag.name === "s-switch" && !tag.hasSpread)
      .filter((tag) => findAttribute(tag, "label") === undefined || readAttributeString(tag, "label")?.trim() === "")
      .map((tag) => toFlag("POS-ACC-02", tag, "This s-switch has no label.", 'Add label={shopify.i18n.translate("receipt-by-email")} that says what the switch turns on.')),
};

function hasOnlyIcons(tag: JsxTag): boolean {
  return tag.children.every((child) => child.name === "s-icon");
}

function hasNoText(tag: JsxTag): boolean {
  return tag.text === "" && !tag.hasExpressionChild && hasOnlyIcons(tag);
}

/** Reads text written between the tags and expressions between them. A string that comes from a variable counts as text. */
export const checkLinkName: PosCheck = {
  ruleId: "POS-ACC-03",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => tag.name === "s-link" && !tag.hasSpread && findAttribute(tag, "accessibilityLabel") === undefined && hasNoText(tag))
      .map((tag) =>
        toFlag(
          "POS-ACC-03",
          tag,
          "This s-link has no text, or only an icon, and no accessibilityLabel, so a screen reader cannot say what it does.",
          'Put text in the link, or add accessibilityLabel={shopify.i18n.translate("edit-customer")}.',
        ),
      ),
};
