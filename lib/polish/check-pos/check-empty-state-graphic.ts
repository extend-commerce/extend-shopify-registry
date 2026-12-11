import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";
import { readAttributeString, type JsxTag } from "./scan-jsx-tags";

const GRAPHIC_SLOT = "graphic";
// Shopify's empty state page also names `circle-info`, but the package has no such icon, so it is left out.
export const EMPTY_STATE_ICON_TYPES: readonly string[] = ["alert-circle", "search", "info"];

function describeProblem(graphic: JsxTag): string | null {
  if (graphic.name !== "s-icon") return `${describeTag(graphic)} is not an s-icon.`;
  if (graphic.hasSpread) return null;
  const iconType = readAttributeString(graphic, "type");
  if (iconType !== null) return EMPTY_STATE_ICON_TYPES.includes(iconType) ? null : `The icon type "${iconType}" is not one of the three.`;
  const hasTypeAttribute = graphic.attributes.some((attribute) => attribute.name === "type");
  return hasTypeAttribute ? null : "The icon has no type.";
}

/** Reads the children written with slot="graphic". It does not read a type kept in a variable. */
export const checkEmptyStateGraphic: PosCheck = {
  ruleId: "POS-FDB-17",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => tag.name === "s-empty-state")
      .flatMap((emptyState) => emptyState.children.filter((child) => readAttributeString(child, "slot") === GRAPHIC_SLOT))
      .flatMap((graphic) => {
        const problem = describeProblem(graphic);
        if (problem === null) return [];
        return [
          {
            ruleId: "POS-FDB-17",
            offset: graphic.offset,
            found: describeTag(graphic),
            message: `The graphic of an s-empty-state is an s-icon with one of these types: ${EMPTY_STATE_ICON_TYPES.join(", ")}. ${problem}`,
            fixHint: 'Use <s-icon slot="graphic" type="search" />, or the allowed type that fits the message.',
          },
        ];
      }),
};
