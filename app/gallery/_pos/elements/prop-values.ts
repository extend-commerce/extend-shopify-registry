import type { KeywordPropSpec, PropSpec, ValueForm } from "./element-spec";

const LENGTH_PATTERN = /^(?:0|-?(?:\d+\.?\d*|\.\d+)(?:px|%))$/;
const LENGTH_PART = "0|-?(?:\\d+\\.?\\d*|\\.\\d+)(?:px|%)";

const FORM_PATTERNS: Record<ValueForm, RegExp> = {
  container: /^@container\b/,
  span: /^span (?:0|-?(?:\d+\.?\d*|\.\d+))$/,
  inset: new RegExp(`^(?:auto (?:${LENGTH_PART})|(?:${LENGTH_PART}) auto)$`),
  translate: new RegExp(`^translate\\((?:${LENGTH_PART})(?:, ?(?:${LENGTH_PART}))?\\)$`),
  section: /^section-\S+(?: \S+)+$/,
  ratio: /^(?:0|-?(?:\d+\.?\d*|\.\d+))(?: ?\/ ?(?:0|-?(?:\d+\.?\d*|\.\d+)))?$/,
};

export function isLengthValue(text: string): boolean {
  return LENGTH_PATTERN.test(text);
}

function describeAllowed(spec: PropSpec): string {
  if (spec.type !== "keyword") return spec.type;
  const parts = [...spec.values];
  if (spec.allowsLength) parts.push("a number followed by px or %");
  if (spec.forms?.includes("container")) parts.push("a @container query");
  return parts.join(", ");
}

function matchesForm(spec: KeywordPropSpec, text: string): boolean {
  return (spec.forms ?? []).some((form) => FORM_PATTERNS[form].test(text));
}

function readKeywordValue(owner: string, name: string, spec: PropSpec & { type: "keyword" }, text: string): string {
  if (matchesForm(spec, text)) return text;
  const parts = text.split(/\s+/).filter(Boolean);
  const maxParts = spec.maxParts ?? 1;
  const allowedWords = new Set([...spec.values, ...(spec.modifiers ?? [])]);
  const isAllowed = parts.length <= maxParts && parts.every((part) => allowedWords.has(part) || (spec.allowsLength === true && isLengthValue(part)));
  if (!isAllowed) {
    throw new RangeError(`<${owner}> ${name} does not accept "${text}". Allowed: ${describeAllowed(spec)}`);
  }
  return parts.join(" ");
}

/**
 * Turns what a template assigned into the value the element stores. An empty string, null and
 * undefined mean "not set" (Preact assigns "" when a prop is removed). A value the types do not allow throws,
 * as POS replaces an extension that sets one with an error screen.
 */
export function normalizePropValue(owner: string, name: string, spec: PropSpec, value: unknown): unknown {
  if (value === null || value === undefined || value === "") return undefined;
  if (spec.type === "keyword") {
    if (typeof value !== "string") throw new TypeError(`<${owner}> ${name} expects a string, got ${typeof value}`);
    return readKeywordValue(owner, name, spec, value);
  }
  if (spec.type === "boolean") return Boolean(value);
  if (spec.type === "number") {
    const number = Number(value);
    if (Number.isNaN(number)) throw new TypeError(`<${owner}> ${name} expects a number, got "${String(value)}"`);
    return number;
  }
  if (spec.type === "string") return String(value);
  return value;
}

/** An attribute is text. A boolean attribute is on whenever it is present. */
export function readAttributeValue(spec: PropSpec, attribute: string | null): string | boolean | null {
  if (spec.type !== "boolean") return attribute;
  return attribute !== null && attribute !== "false";
}
