import type { KeywordPropSpec, PlainPropSpec } from "./element-spec";

export const SIZE_KEYWORDS = [
  "small-500",
  "small-400",
  "small-300",
  "small-200",
  "small-100",
  "small",
  "base",
  "large",
  "large-100",
  "large-200",
  "large-300",
  "large-400",
  "large-500",
] as const;

const SPACING_KEYWORDS = [...SIZE_KEYWORDS, "none"];

function spacing(maxParts?: number): KeywordPropSpec {
  return { type: "keyword", values: SPACING_KEYWORDS, ...(maxParts ? { maxParts } : {}) };
}

export const ID_PROP: Record<"id", PlainPropSpec> = { id: { type: "string" } };

export const PADDING_PROPS = {
  padding: spacing(4),
  paddingBlock: spacing(2),
  paddingBlockStart: spacing(),
  paddingBlockEnd: spacing(),
  paddingInline: spacing(2),
  paddingInlineStart: spacing(),
  paddingInlineEnd: spacing(),
} as const satisfies Record<string, KeywordPropSpec>;

export const SIZE_PROPS = {
  blockSize: { type: "keyword", values: ["auto"], allowsLength: true },
  inlineSize: { type: "keyword", values: ["auto"], allowsLength: true },
  minBlockSize: { type: "keyword", values: [], allowsLength: true },
  minInlineSize: { type: "keyword", values: [], allowsLength: true },
  maxBlockSize: { type: "keyword", values: ["none"], allowsLength: true },
  maxInlineSize: { type: "keyword", values: ["none"], allowsLength: true },
} as const satisfies Record<string, KeywordPropSpec>;

export const GAP_PROP: KeywordPropSpec = spacing(2);
export const SINGLE_GAP_PROP: KeywordPropSpec = spacing();
