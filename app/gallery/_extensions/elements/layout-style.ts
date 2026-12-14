import { resolvePadding } from "../../_pos/elements/box-model";

export type LayoutKind = "box" | "clickable" | "grid" | "grid-item" | "scroll" | "stack";

export interface LayoutStyle {
  readonly host: readonly string[];
  readonly queries: string;
}

interface Clause {
  readonly containerName: string | undefined;
  readonly condition: string | undefined;
  readonly value: string;
}

interface QueryRule {
  readonly containerName: string | undefined;
  readonly condition: string;
  readonly prop: string;
  readonly value: string;
}

const BORDER_STYLES = new Set(["auto", "dashed", "dotted", "none", "solid"]);
const WIDTH_SIDES = ["border-block-start-width", "border-inline-end-width", "border-block-end-width", "border-inline-start-width"] as const;
const STYLE_SIDES = ["border-block-start-style", "border-inline-end-style", "border-block-end-style", "border-inline-start-style"] as const;
const RADIUS_SIDES = ["border-start-start-radius", "border-start-end-radius", "border-end-end-radius", "border-end-start-radius"] as const;
const SIZE_PROPERTIES = [
  ["blockSize", "block-size"],
  ["inlineSize", "inline-size"],
  ["minBlockSize", "min-block-size"],
  ["minInlineSize", "min-inline-size"],
  ["maxBlockSize", "max-block-size"],
  ["maxInlineSize", "max-inline-size"],
] as const;

const RESPONSIVE_PROPS = [
  "alignContent",
  "alignItems",
  "blockSize",
  "border",
  "borderRadius",
  "borderStyle",
  "borderWidth",
  "columnGap",
  "direction",
  "display",
  "gap",
  "gridColumn",
  "gridRow",
  "gridTemplateColumns",
  "gridTemplateRows",
  "inlineSize",
  "justifyContent",
  "justifyItems",
  "maxBlockSize",
  "maxInlineSize",
  "minBlockSize",
  "minInlineSize",
  "padding",
  "paddingBlock",
  "paddingBlockEnd",
  "paddingBlockStart",
  "paddingInline",
  "paddingInlineEnd",
  "paddingInlineStart",
  "placeContent",
  "placeItems",
  "rowGap",
] as const;

function spaceValue(keyword: string): string {
  return keyword === "none" ? "0" : `var(--ext-space-${keyword})`;
}

function radiusValue(keyword: string): string {
  if (keyword === "none") return "0";
  if (keyword === "max") return "var(--ext-radius-max)";
  return `var(--ext-radius-${keyword})`;
}

function borderWidthValue(keyword: string): string {
  return keyword === "none" ? "0" : `var(--ext-size-border-${keyword})`;
}

function borderColorValue(keyword: string): string {
  if (keyword === "strong") return "var(--ext-color-text)";
  if (keyword === "subdued") return "var(--ext-color-border-subdued)";
  return "var(--ext-color-border)";
}

function borderStyleValue(keyword: string): string {
  return keyword === "auto" ? "solid" : keyword;
}

function isQueryCondition(text: string): boolean {
  return /inline-size|block-size|width|height|[<>]/.test(text);
}

function findBalancedEnd(text: string, openAt: number): number {
  let depth = 0;
  for (let index = openAt; index < text.length; index += 1) {
    if (text[index] === "(") depth += 1;
    if (text[index] === ")") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function splitClauses(text: string): string[] {
  const clauses: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === "(") depth += 1;
    if (text[index] === ")") depth -= 1;
    if (text[index] === "," && depth === 0) {
      clauses.push(text.slice(start, index));
      start = index + 1;
    }
  }
  clauses.push(text.slice(start));
  return clauses.map((clause) => clause.trim()).filter((clause) => clause !== "");
}

function parseClause(clause: string): Clause {
  const open = clause.indexOf("(");
  if (open === -1) return { containerName: undefined, condition: undefined, value: clause };
  const close = findBalancedEnd(clause, open);
  if (close === -1) return { containerName: undefined, condition: undefined, value: clause };
  const condition = clause.slice(open + 1, close);
  if (!isQueryCondition(condition)) return { containerName: undefined, condition: undefined, value: clause };
  const name = clause.slice(0, open).trim();
  return { containerName: name === "" ? undefined : name, condition, value: clause.slice(close + 1).trim() };
}

/** Splits a container query into its conditions and its fallback. A plain value is one fallback clause. */
export function readResponsiveClauses(value: string): Clause[] {
  const body = value.startsWith("@container") ? value.slice("@container".length).trim() : value;
  return splitClauses(body).map(parseClause);
}

function spreadWords(value: string): [string, string, string, string] {
  const words = value.split(/\s+/).filter(Boolean);
  const [first = "none", second = first, third = first, fourth = second] = words;
  if (words.length === 3) return [first, second, third, second];
  if (words.length === 2) return [first, second, first, second];
  return [first, second, third, fourth];
}

function paddingDeclarations(values: Readonly<Record<string, string>>): string[] {
  const sides = resolvePadding(values);
  const entries = [
    ["padding-block-start", sides.blockStart],
    ["padding-inline-end", sides.inlineEnd],
    ["padding-block-end", sides.blockEnd],
    ["padding-inline-start", sides.inlineStart],
  ] as const;
  return entries.flatMap(([property, keyword]) => (keyword === undefined ? [] : [`${property}: ${spaceValue(keyword)}`]));
}

function gapDeclarations(values: Readonly<Record<string, string>>): string[] {
  const gap = values.gap?.split(/\s+/).filter(Boolean) ?? [];
  const [rowFromGap, columnFromGap = rowFromGap] = gap;
  const row = values.rowGap ?? rowFromGap;
  const column = values.columnGap ?? columnFromGap;
  return [...(row ? [`row-gap: ${spaceValue(row)}`] : []), ...(column ? [`column-gap: ${spaceValue(column)}`] : [])];
}

function parseBorderShorthand(value: string | undefined): { width: string; color: string; style: string } {
  const words = value?.split(/\s+/).filter(Boolean) ?? [];
  const width = words[0] ?? "none";
  let color = "base";
  let style = "auto";
  if (words.length >= 2 && BORDER_STYLES.has(words[1])) style = words[1];
  else if (words.length >= 2) color = words[1];
  if (words.length >= 3) style = words[2];
  return { width, color, style };
}

function borderDeclarations(values: Readonly<Record<string, string>>): string[] {
  const hasBorder = values.border !== undefined || values.borderWidth !== undefined || values.borderStyle !== undefined || values.borderColor !== undefined;
  if (!hasBorder) return [];
  const shorthand = parseBorderShorthand(values.border);
  const widths = spreadWords(values.borderWidth ?? shorthand.width);
  const styles = spreadWords(values.borderStyle ?? shorthand.style);
  const color = borderColorValue(values.borderColor ?? shorthand.color);
  const widthRules = WIDTH_SIDES.map((property, index) => `${property}: ${borderWidthValue(widths[index])}`);
  const styleRules = STYLE_SIDES.map((property, index) => `${property}: ${borderStyleValue(styles[index])}`);
  return [...widthRules, ...styleRules, `border-color: ${color}`];
}

function radiusDeclarations(value: string | undefined): string[] {
  if (value === undefined) return [];
  const corners = spreadWords(value);
  return RADIUS_SIDES.map((property, index) => `${property}: ${radiusValue(corners[index])}`);
}

function backgroundDeclaration(value: string | undefined): string[] {
  if (value === undefined || value === "transparent") return [];
  if (value === "subdued") return ["background: var(--ext-color-subdued-fill)"];
  if (value === "base") return ["background: var(--ext-color-surface)"];
  return [];
}

function sizeDeclarations(values: Readonly<Record<string, string>>): string[] {
  return SIZE_PROPERTIES.flatMap(([name, property]) => (values[name] === undefined ? [] : [`${property}: ${values[name]}`]));
}

function passThrough(values: Readonly<Record<string, string>>, name: string, property: string): string[] {
  const value = values[name];
  return value === undefined ? [] : [`${property}: ${value}`];
}

function kindDeclarations(kind: LayoutKind, values: Readonly<Record<string, string>>): string[] {
  if (kind === "stack") {
    const inline = values.direction === "inline";
    return ["display: flex", `flex-direction: ${inline ? "row" : "column"}`, ...(inline ? ["flex-wrap: wrap"] : [])];
  }
  if (kind === "grid") return ["display: grid"];
  if (kind === "scroll") {
    const [block = "auto", inline = block] = values.overflow?.split(/\s+/) ?? [];
    return [`overflow-block: ${block}`, `overflow-inline: ${inline}`];
  }
  return [];
}

function declarationsFor(kind: LayoutKind, values: Readonly<Record<string, string>>): string[] {
  return [
    ...kindDeclarations(kind, values),
    ...sizeDeclarations(values),
    ...paddingDeclarations(values),
    ...gapDeclarations(values),
    ...borderDeclarations(values),
    ...radiusDeclarations(values.borderRadius),
    ...backgroundDeclaration(values.background),
    ...passThrough(values, "alignItems", "align-items"),
    ...passThrough(values, "alignContent", "align-content"),
    ...passThrough(values, "justifyContent", "justify-content"),
    ...passThrough(values, "justifyItems", "justify-items"),
    ...passThrough(values, "placeItems", "place-items"),
    ...passThrough(values, "placeContent", "place-content"),
    ...passThrough(values, "gridTemplateColumns", "grid-template-columns"),
    ...passThrough(values, "gridTemplateRows", "grid-template-rows"),
    ...passThrough(values, "gridColumn", "grid-column"),
    ...passThrough(values, "gridRow", "grid-row"),
    ...passThrough(values, "position", "position"),
    ...passThrough(values, "insetBlock", "inset-block"),
    ...passThrough(values, "insetInline", "inset-inline"),
    ...(values.transform !== undefined && values.transform !== "none" ? [`transform: ${values.transform}`] : []),
    ...(values.overflow !== undefined && kind !== "scroll" ? [`overflow: ${values.overflow}`] : []),
    ...(values.display === "none" ? ["display: none"] : []),
  ];
}

function plainValues(values: Record<string, unknown>): Record<string, string> {
  const plain: Record<string, string> = {};
  for (const [name, value] of Object.entries(values)) {
    if (typeof value === "string" && !value.startsWith("@container")) plain[name] = value;
  }
  return plain;
}

function queryRules(values: Record<string, unknown>): QueryRule[] {
  const rules: QueryRule[] = [];
  for (const name of RESPONSIVE_PROPS) {
    const value = values[name];
    if (typeof value !== "string" || !value.startsWith("@container")) continue;
    for (const clause of readResponsiveClauses(value)) {
      if (clause.condition === undefined) continue;
      rules.push({ containerName: clause.containerName, condition: clause.condition, prop: name, value: clause.value });
    }
  }
  return rules;
}

function fallbackOverrides(values: Record<string, unknown>): Record<string, string> {
  const overrides: Record<string, string> = {};
  for (const name of RESPONSIVE_PROPS) {
    const value = values[name];
    if (typeof value !== "string" || !value.startsWith("@container")) continue;
    const fallback = readResponsiveClauses(value).find((clause) => clause.condition === undefined);
    if (fallback) overrides[name] = fallback.value;
  }
  return overrides;
}

function renderQueries(kind: LayoutKind, base: Readonly<Record<string, string>>, rules: readonly QueryRule[]): string {
  const groups = new Map<string, { containerName: string | undefined; condition: string; items: QueryRule[] }>();
  for (const rule of rules) {
    const key = `${rule.containerName ?? ""}|${rule.condition}`;
    const group = groups.get(key) ?? { containerName: rule.containerName, condition: rule.condition, items: [] };
    group.items.push(rule);
    groups.set(key, group);
  }
  return [...groups.values()]
    .map((group) => {
      const merged = { ...base };
      for (const item of group.items) merged[item.prop] = item.value;
      const body = declarationsFor(kind, merged).map((declaration) => `${declaration} !important`).join("; ");
      const name = group.containerName === undefined ? "" : `${group.containerName} `;
      return `@container ${name}(${group.condition}) { :host { ${body}; } }`;
    })
    .join("\n");
}

/** Host declarations and `@container` rules for one layout element. */
export function describeLayout(values: Record<string, unknown>, kind: LayoutKind): LayoutStyle {
  const base = { ...plainValues(values), ...fallbackOverrides(values) };
  return { host: declarationsFor(kind, base), queries: renderQueries(kind, base, queryRules(values)) };
}

/** One responsive value, for props such as `s-text`'s display that are not part of the box model. */
export function describeResponsiveDeclarations(value: unknown, toDeclarations: (plain: string) => readonly string[]): LayoutStyle {
  if (typeof value !== "string") return { host: [], queries: "" };
  if (!value.startsWith("@container")) return { host: toDeclarations(value), queries: "" };
  const clauses = readResponsiveClauses(value);
  const fallback = clauses.find((clause) => clause.condition === undefined);
  const host = fallback ? toDeclarations(fallback.value) : [];
  const queries = clauses
    .filter((clause) => clause.condition !== undefined)
    .map((clause) => {
      const body = toDeclarations(clause.value).map((declaration) => `${declaration} !important`).join("; ");
      const name = clause.containerName === undefined ? "" : `${clause.containerName} `;
      return `@container ${name}(${clause.condition}) { :host { ${body}; } }`;
    })
    .join("\n");
  return { host, queries };
}
