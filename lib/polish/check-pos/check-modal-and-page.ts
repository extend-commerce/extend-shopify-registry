import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";
import { findAttribute, readAttributeString, type JsxTag } from "./scan-jsx-tags";

const SECONDARY_ACTIONS_SLOT = "secondary-actions";

function hasHeading(modal: JsxTag): boolean {
  if (modal.hasSpread) return true;
  const heading = findAttribute(modal, "heading");
  if (heading === undefined) return false;
  return readAttributeString(modal, "heading")?.trim() !== "";
}

export const checkModalHeading: PosCheck = {
  ruleId: "POS-MOD-02",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => tag.name === "s-modal" && !hasHeading(tag))
      .map((tag) => ({
        ruleId: "POS-MOD-02",
        offset: tag.offset,
        found: describeTag(tag),
        message: "This s-modal has no heading.",
        fixHint: "Add a short heading that says the modal's purpose or action, for example heading=\"Delete customer\".",
      })),
};

// Tags written inside a `{...}` expression are not counted: `{a ? <s-button slot=... /> : <s-button slot=... />}` shows one.
function findExtraSecondaryActions(parent: JsxTag): JsxTag[] {
  return parent.children
    .filter((child) => !child.isInExpression && readAttributeString(child, "slot") === SECONDARY_ACTIONS_SLOT)
    .slice(1);
}

function findExtrasInParents(parentName: string, tags: JsxTag[]): JsxTag[] {
  return tags.filter((tag) => tag.name === parentName).flatMap(findExtraSecondaryActions);
}

export const checkPageSecondaryAction: PosCheck = {
  ruleId: "POS-MOD-10",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    findExtrasInParents("s-page", tags).map((tag) => ({
      ruleId: "POS-MOD-10",
      offset: tag.offset,
      found: describeTag(tag),
      message: `An s-page takes one element in its ${SECONDARY_ACTIONS_SLOT} slot. This is another one.`,
      fixHint: "Keep the page's most important action in the slot. Move the rest into the page body.",
    })),
};

// Walks through fragments, because a fragment around the page does not change the root.
function findRootTags(tags: JsxTag[]): JsxTag[] {
  const expand = (tag: JsxTag): JsxTag[] => (tag.name === "" ? tag.children.flatMap(expand) : [tag]);
  return tags.filter((tag) => tag.parent === null).flatMap(expand);
}

/**
 * The scanner does not follow components, so this reads the s-* tags that start a returned tree.
 * It flags only when the file has such a root and none of them is an s-page.
 */
export const checkModalRoot: PosCheck = {
  ruleId: "POS-MOD-16",
  needsTarget: true,
  run: ({ tags }, target): PosRawFlag[] => {
    if (target.kind !== "modal") return [];
    const roots = findRootTags(tags).filter((tag) => tag.name.startsWith("s-"));
    if (roots.length === 0 || roots.some((root) => root.name === "s-page")) return [];
    return [
      {
        ruleId: "POS-MOD-16",
        offset: roots[0].offset,
        found: describeTag(roots[0]),
        message: `A modal target starts with an s-page. This one starts with ${roots[0].name}.`,
        fixHint: "Wrap the content in s-page with a heading, and put the content in s-scroll-box inside it.",
      },
    ];
  },
};
