/** Whole values the package spells as a template, rather than as a list of keywords. */
export const VALUE_FORMS = ["container", "span", "inset", "translate", "section", "ratio"] as const;
export type ValueForm = (typeof VALUE_FORMS)[number];

export interface KeywordPropSpec {
  readonly type: "keyword";
  /** The single-word keywords the types allow. The empty string, which means "not set", is always accepted. */
  readonly values: readonly string[];
  /** Words that only appear next to a keyword, such as `safe` in `safe center`. */
  readonly modifiers?: readonly string[];
  /** The most words one value may have. The types spell shorthand like `base none` as a union. */
  readonly maxParts?: number;
  /** Whether the types also allow a number followed by `px` or `%`. */
  readonly allowsLength?: boolean;
  /** Template arms the types allow for the whole value, such as `@container...`. Absent on POS, whose types have none. */
  readonly forms?: readonly ValueForm[];
  readonly default?: string;
}

export interface PlainPropSpec {
  readonly type: "string" | "boolean" | "number" | "object";
  readonly default?: string | boolean | number;
}

export type PropSpec = KeywordPropSpec | PlainPropSpec;

/** What one element accepts and fires, written from the 2026-10 types. The drift tests compare it with the package. */
export interface ElementSpec {
  readonly tag: string;
  readonly props: Readonly<Record<string, PropSpec>>;
  /** Lowercase event names, such as `rowclick`. Each one also gets an `on<event>` property. */
  readonly events: readonly string[];
  /** Named slots in kebab case. Every element also has a default slot. */
  readonly slots: readonly string[];
}
