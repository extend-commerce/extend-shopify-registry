import { readAttributeString, type JsxTag } from "../check-jsx/scan-jsx-tags";
import { BOTH_SURFACES, createFlag, hasAttribute, type ExtensionCheck, type ExtensionRawFlag } from "./extension-check";

const ICON_AND_IMAGE_TAGS = new Set(["s-icon", "s-image"]);

export const checkImageAlt: ExtensionCheck = {
  ruleId: "EXT-CMP-18",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) =>
    tags
      .filter((tag) => (tag.name === "s-image" || tag.name === "s-product-thumbnail") && !hasAttribute(tag, "alt") && !tag.hasSpread)
      .map((tag) => createFlag("EXT-CMP-18", tag.offset, `<${tag.name}>`, "An image has alt text that says what the image is for.", "Add alt. Use s-icon for a decorative mark.")),
};

export const checkScrollBoxName: ExtensionCheck = {
  ruleId: "EXT-ACC-01",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) =>
    tags
      .filter((tag) => tag.name === "s-scroll-box" && !hasAttribute(tag, "accessibilityLabel") && !tag.hasSpread)
      .map((tag) => createFlag("EXT-ACC-01", tag.offset, "<s-scroll-box>", "A scroll box has an accessibilityLabel that says what scrolls.", "Add accessibilityLabel, for example Past orders.")),
};

/** An image names the clickable when it has alt text. An alt that is an expression may hold text, so it counts. */
function hasName(child: JsxTag): boolean {
  if (child.hasSpread || hasAttribute(child, "accessibilityLabel")) return true;
  return child.name === "s-image" && hasAttribute(child, "alt") && readAttributeString(child, "alt") !== "";
}

function hasOnlyIconsAndImages(tag: JsxTag): boolean {
  const elements = tag.children.filter((child) => !child.isInExpression);
  return elements.length > 0 && elements.every((child) => ICON_AND_IMAGE_TAGS.has(child.name));
}

export const checkClickableName: ExtensionCheck = {
  ruleId: "EXT-ACC-02",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) =>
    tags
      .filter((tag) => tag.name === "s-clickable" && !hasAttribute(tag, "accessibilityLabel") && !tag.hasSpread)
      .flatMap((tag): ExtensionRawFlag[] => {
        const hasVisibleText = tag.textParts.length > 0 || tag.hasExpressionChild;
        if (hasVisibleText || !hasOnlyIconsAndImages(tag) || tag.children.some(hasName)) return [];
        return [createFlag("EXT-ACC-02", tag.offset, "<s-clickable>", "An s-clickable with no visible text has an accessibilityLabel.", "Add accessibilityLabel that names the action.")];
      }),
};
