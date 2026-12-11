import type { PlainPropSpec } from "./element-spec";

/** Events of every field and picker in the 2026-10 types. */
export const FIELD_EVENTS: readonly string[] = ["blur", "change", "focus", "input"];

export const DISABLED_PROP: PlainPropSpec = { type: "boolean" };
export const STRING_PROP: PlainPropSpec = { type: "string" };
export const VALUE_PROP: PlainPropSpec = { type: "string", default: "" };

/** `label`, `details` and `error`, which every field with a visible frame has. */
export const FIELD_TEXT_PROPS = {
  label: STRING_PROP,
  details: STRING_PROP,
  error: STRING_PROP,
} as const satisfies Record<string, PlainPropSpec>;

/** The props of a field you type into, which `s-number-field` has. */
export const ENTRY_PROPS = {
  disabled: DISABLED_PROP,
  value: VALUE_PROP,
  ...FIELD_TEXT_PROPS,
  placeholder: STRING_PROP,
  required: { type: "boolean" },
} as const satisfies Record<string, PlainPropSpec>;

/** The props that `s-text-field`, `s-email-field` and `s-text-area` share. */
export const TEXT_ENTRY_PROPS = {
  ...ENTRY_PROPS,
  maxLength: { type: "number" },
} as const satisfies Record<string, PlainPropSpec>;
