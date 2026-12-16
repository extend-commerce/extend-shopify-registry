export interface PaddingProps {
  readonly padding?: unknown;
  readonly paddingBlock?: unknown;
  readonly paddingBlockStart?: unknown;
  readonly paddingBlockEnd?: unknown;
  readonly paddingInline?: unknown;
  readonly paddingInlineStart?: unknown;
  readonly paddingInlineEnd?: unknown;
}

export interface SizeProps {
  readonly blockSize?: unknown;
  readonly inlineSize?: unknown;
  readonly minBlockSize?: unknown;
  readonly minInlineSize?: unknown;
  readonly maxBlockSize?: unknown;
  readonly maxInlineSize?: unknown;
}

interface Sides {
  blockStart: string | undefined;
  inlineEnd: string | undefined;
  blockEnd: string | undefined;
  inlineStart: string | undefined;
}

const SIZE_DECLARATIONS = [
  ["blockSize", "block-size"],
  ["inlineSize", "inline-size"],
  ["minBlockSize", "min-block-size"],
  ["minInlineSize", "min-inline-size"],
  ["maxBlockSize", "max-block-size"],
  ["maxInlineSize", "max-inline-size"],
] as const;

export function toSpaceValue(keyword: string): string {
  return keyword === "none" ? "0" : `var(--pos-space-${keyword})`;
}

function splitWords(value: unknown): string[] {
  return typeof value === "string" ? value.split(/\s+/).filter(Boolean) : [];
}

function readShorthandSides(words: string[]): Sides {
  const [first, second = first, third = first, fourth = second] = words;
  return { blockStart: first, inlineEnd: second, blockEnd: third, inlineStart: fourth };
}

function readPairSides(words: string[]): [string | undefined, string | undefined] {
  const [start, end = start] = words;
  return [start, end];
}

/** CSS-like order: `padding`, then the axis pairs, then the single sides, as Shopify's types describe. */
export function resolvePadding(props: PaddingProps): Sides {
  const sides = readShorthandSides(splitWords(props.padding));
  const [blockStart, blockEnd] = readPairSides(splitWords(props.paddingBlock));
  const [inlineStart, inlineEnd] = readPairSides(splitWords(props.paddingInline));
  return {
    blockStart: pick(props.paddingBlockStart, blockStart, sides.blockStart),
    blockEnd: pick(props.paddingBlockEnd, blockEnd, sides.blockEnd),
    inlineStart: pick(props.paddingInlineStart, inlineStart, sides.inlineStart),
    inlineEnd: pick(props.paddingInlineEnd, inlineEnd, sides.inlineEnd),
  };
}

function pick(...candidates: unknown[]): string | undefined {
  const found = candidates.find((candidate) => typeof candidate === "string" && candidate !== "");
  return typeof found === "string" ? found : undefined;
}

export function describePadding(props: PaddingProps): string[] {
  const sides = resolvePadding(props);
  const entries = [
    ["padding-block-start", sides.blockStart],
    ["padding-inline-end", sides.inlineEnd],
    ["padding-block-end", sides.blockEnd],
    ["padding-inline-start", sides.inlineStart],
  ] as const;
  return entries.flatMap(([property, keyword]) => (keyword === undefined ? [] : [`${property}: ${toSpaceValue(keyword)}`]));
}

export function describeSize(props: SizeProps): string[] {
  return SIZE_DECLARATIONS.flatMap(([name, property]) => {
    const value = props[name];
    return typeof value === "string" ? [`${property}: ${value}`] : [];
  });
}
