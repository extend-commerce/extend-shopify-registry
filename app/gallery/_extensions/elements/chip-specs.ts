// Prop lists are the 2026-10 package types, read by scripts/read-extension-types.mjs. The drift test is the check.
import type { ElementSpec } from "../../_pos/elements/element-spec";

export const CHIP_SPEC: ElementSpec = {
  tag: "s-chip",
  props: {
    id: { type: "string" },
    accessibilityLabel: { type: "string" },
  },
  events: [],
  slots: ["graphic"],
};

export const CLICKABLE_CHIP_SPEC: ElementSpec = {
  tag: "s-clickable-chip",
  props: {
    id: { type: "string" },
    hidden: { type: "boolean" },
    disabled: { type: "boolean" },
    accessibilityLabel: { type: "string" },
    href: { type: "string" },
    removable: { type: "boolean" },
  },
  events: ["afterhide","click","remove"],
  slots: ["graphic"],
};

export const CLIPBOARD_ITEM_SPEC: ElementSpec = {
  tag: "s-clipboard-item",
  props: {
    id: { type: "string" },
    text: { type: "string" },
  },
  events: ["copy","copyerror"],
  slots: [],
};
