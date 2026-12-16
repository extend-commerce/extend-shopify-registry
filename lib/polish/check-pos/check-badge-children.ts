import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";

export const checkBadgeChildren: PosCheck = {
  ruleId: "POS-FDB-12",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => tag.name === "s-badge" && tag.children.length > 0)
      .map((badge) => ({
        ruleId: "POS-FDB-12",
        offset: badge.children[0].offset,
        found: `${describeTag(badge)} with ${describeTag(badge.children[0])}`,
        message: "An s-badge shows plain text. This one holds another tag.",
        fixHint: "Put a short word or phrase in the badge. Put an icon or anything else next to it, not inside it.",
      })),
};
