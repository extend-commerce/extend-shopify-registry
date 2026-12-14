import { findUnknownIconHits } from "../check-jsx/find-unknown-icons";
import { BOTH_SURFACES, createFlag, type ExtensionCheck } from "./extension-check";
import { EXTENSION_ICONS } from "./extension-icons";

const ICON_PROPS = [
  { tag: "s-icon", attribute: "type" },
  { tag: "s-badge", attribute: "icon" },
  { tag: "s-text-field", attribute: "icon" },
  { tag: "s-number-field", attribute: "icon" },
];

export const checkIconType: ExtensionCheck = {
  ruleId: "EXT-CMP-21",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) =>
    findUnknownIconHits(tags, ICON_PROPS, ["", ...EXTENSION_ICONS]).map((hit) =>
      createFlag(
        "EXT-CMP-21",
        hit.offset,
        `"${hit.name}"`,
        `"${hit.name}" is not in the icon list.`,
        "Pick a name from the icon list, for example cart, info or search. The Dev MCP's validate lists them.",
      ),
    ),
};
