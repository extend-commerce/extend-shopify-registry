import { readAttributeString, type JsxTag } from "../check-jsx/scan-jsx-tags";
import { BOTH_SURFACES, createFlag, hasAttribute, isCustomComponent, type ExtensionCheck, type ExtensionRawFlag } from "./extension-check";

function findRoot(tag: JsxTag): JsxTag {
  let root = tag;
  while (root.parent) root = root.parent;
  return root;
}

function groupByRoot(tags: readonly JsxTag[]): JsxTag[][] {
  const trees = new Map<JsxTag, JsxTag[]>();
  for (const tag of tags) {
    const root = findRoot(tag);
    trees.set(root, [...(trees.get(root) ?? []), tag]);
  }
  return [...trees.values()];
}

function isLiteral(tag: JsxTag, name: string): boolean {
  return !hasAttribute(tag, name) || readAttributeString(tag, name) !== null;
}

/** The other half of a pair can be written anywhere that this tree cannot see, unless the whole tree is written out. */
function isFullyWrittenOut(tree: readonly JsxTag[]): boolean {
  return tree.every((tag) => !tag.hasSpread && !isCustomComponent(tag) && isLiteral(tag, "id") && isLiteral(tag, "interestFor"));
}

function findMismatches(tree: readonly JsxTag[]): ExtensionRawFlag[] {
  if (!isFullyWrittenOut(tree)) return [];
  const ids = new Set(tree.flatMap((tag) => readAttributeString(tag, "id") ?? []));
  const tooltips = tree.filter((tag) => tag.name === "s-tooltip" && hasAttribute(tag, "id"));
  const triggers = tree.filter((tag) => hasAttribute(tag, "interestFor"));
  const interests = new Set(triggers.flatMap((tag) => readAttributeString(tag, "interestFor") ?? []));
  const lonelyTooltips = tooltips.filter((tag) => !interests.has(readAttributeString(tag, "id") ?? ""));
  const lonelyTriggers = triggers.filter((tag) => !ids.has(readAttributeString(tag, "interestFor") ?? ""));
  if (lonelyTooltips.length === 0 || lonelyTriggers.length === 0) return [];
  const tooltipIds = lonelyTooltips.map((tag) => readAttributeString(tag, "id")).join(", ");
  return lonelyTriggers.map((tag) =>
    createFlag(
      "EXT-CMP-12",
      tag.offset,
      `interestFor="${readAttributeString(tag, "interestFor")}"`,
      `interestFor matches no id in this tree. The tooltip here has id ${tooltipIds}.`,
      "Make interestFor and the tooltip id the same string.",
    ),
  );
}

/** Flags only a tree where both halves are written as plain strings and none matches. A half in another file passes. */
export const checkTooltipPair: ExtensionCheck = {
  ruleId: "EXT-CMP-12",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) => groupByRoot(tags).flatMap(findMismatches),
};
