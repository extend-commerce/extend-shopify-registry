import type { KeywordPropSpec, ValueForm } from "../../_pos/elements/element-spec";

/** Writes a keyword prop the way `element-specs.ts` does, for the spec files that sit beside it. */
export function keyword(
  values: readonly string[],
  options: { modifiers?: readonly string[]; maxParts?: number; allowsLength?: boolean; forms?: readonly ValueForm[] } = {},
): KeywordPropSpec {
  return {
    type: "keyword",
    values,
    ...(options.modifiers ? { modifiers: options.modifiers } : {}),
    ...(options.maxParts ? { maxParts: options.maxParts } : {}),
    ...(options.allowsLength ? { allowsLength: true } : {}),
    ...(options.forms ? { forms: options.forms } : {}),
  };
}
