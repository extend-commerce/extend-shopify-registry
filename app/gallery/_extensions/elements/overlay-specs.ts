// Prop lists are the 2026-10 package types, read by scripts/read-extension-types.mjs. The drift test is the check.
import type { ElementSpec } from "../../_pos/elements/element-spec";
import { keyword } from "./keyword-spec";

export const MODAL_SPEC: ElementSpec = {
  tag: "s-modal",
  props: {
    size: keyword(["base","large","large-100","max","small","small-100"]),
    id: { type: "string" },
    heading: { type: "string" },
    accessibilityLabel: { type: "string" },
    padding: keyword(["base","none"]),
    hideOverlay: { type: "object" },
  },
  events: ["afterhide","aftershow","hide","show"],
  slots: ["primary-action","secondary-actions"],
};

export const SHEET_SPEC: ElementSpec = {
  tag: "s-sheet",
  props: {
    afterhide: { type: "object" },
    aftershow: { type: "object" },
    accessibilityLabel: { type: "string" },
    id: { type: "string" },
    heading: { type: "string" },
    defaultOpen: { type: "boolean" },
    hideOverlay: { type: "object" },
  },
  events: ["afterhide","aftershow","hide","show"],
  slots: ["primary-action","secondary-actions"],
};

export const POPOVER_SPEC: ElementSpec = {
  tag: "s-popover",
  props: {
    id: { type: "string" },
    blockSize: keyword(["auto"], { allowsLength: true }),
    inlineSize: keyword(["auto"], { allowsLength: true }),
    maxBlockSize: keyword(["none"], { allowsLength: true }),
    maxInlineSize: keyword(["none"], { allowsLength: true }),
    minBlockSize: keyword([], { allowsLength: true }),
    minInlineSize: keyword([], { allowsLength: true }),
  },
  events: ["hide","show"],
  slots: [],
};

export const TOOLTIP_SPEC: ElementSpec = {
  tag: "s-tooltip",
  props: {
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const MENU_SPEC: ElementSpec = {
  tag: "s-menu",
  props: {
    accessibilityLabel: { type: "string" },
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const DETAILS_SPEC: ElementSpec = {
  tag: "s-details",
  props: {
    id: { type: "string" },
    defaultOpen: { type: "boolean" },
    open: { type: "boolean" },
    toggleTransition: keyword(["auto","none"]),
  },
  events: ["aftertoggle","toggle"],
  slots: [],
};

export const SUMMARY_SPEC: ElementSpec = {
  tag: "s-summary",
  props: {
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const ANNOUNCEMENT_SPEC: ElementSpec = {
  tag: "s-announcement",
  props: {
    dismiss: { type: "object" },
  },
  events: ["aftertoggle","dismiss","toggle"],
  slots: [],
};

export const BUTTON_GROUP_SPEC: ElementSpec = {
  tag: "s-button-group",
  props: {
    accessibilityLabel: { type: "string" },
    id: { type: "string" },
  },
  events: [],
  slots: ["primary-action","secondary-actions"],
};
