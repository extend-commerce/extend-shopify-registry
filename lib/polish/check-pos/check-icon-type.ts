import { KNOWN_POS_ICONS } from "@/app/gallery/_pos/known-package-surface";

import { findUnknownIconHits } from "../check-jsx/find-unknown-icons";
import { type PosCheck, type PosRawFlag } from "./pos-check";

export const checkIconType: PosCheck = {
  ruleId: "POS-VIS-05",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    findUnknownIconHits(tags, [{ tag: "s-icon", attribute: "type" }], KNOWN_POS_ICONS).map((hit) => ({
      ruleId: "POS-VIS-05",
      offset: hit.offset,
      found: `type="${hit.name}"`,
      message: `"${hit.name}" is not an icon in the POS icon catalog.`,
      fixHint: "Pick a name from the POS icon list, for example search, cart or settings. The Dev MCP's validate lists them.",
    })),
};
