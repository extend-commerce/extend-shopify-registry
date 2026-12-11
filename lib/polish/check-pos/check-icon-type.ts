import { KNOWN_POS_ICONS } from "@/app/gallery/_pos/known-package-surface";

import { type PosCheck, type PosRawFlag } from "./pos-check";
import { findAttribute, readAttributeString } from "./scan-jsx-tags";

export const checkIconType: PosCheck = {
  ruleId: "POS-VIS-05",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => tag.name === "s-icon")
      .flatMap((tag) => {
        const type = readAttributeString(tag, "type");
        const attribute = findAttribute(tag, "type");
        if (type === null || attribute === undefined || KNOWN_POS_ICONS.includes(type)) return [];
        return [
          {
            ruleId: "POS-VIS-05",
            offset: attribute.offset,
            found: `type="${type}"`,
            message: `"${type}" is not an icon in the POS icon catalog.`,
            fixHint: "Pick a name from the POS icon list, for example search, cart or settings. The Dev MCP's validate lists them.",
          },
        ];
      }),
};
