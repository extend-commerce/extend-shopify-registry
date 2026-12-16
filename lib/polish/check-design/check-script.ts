import { checkClassList } from "./check-class-list";
import { checkCss } from "./check-css";
import { checkDeclaration, isCheckedProperty, type DeclarationContext } from "./check-declaration";
import { type RawFlag } from "./design-flag";
import { maskCss } from "./parse-css";
import { scanScript, type ScriptLiteral } from "./scan-script";

export type LiteralKey = { name: string; separator: ":" | "="; offset: number };

// JSX attributes that hold a colour. Other attributes (href, id, tone) never do.
const COLOUR_ATTRIBUTES = new Set(["fill", "stroke", "color", "stop-color", "flood-color", "lighting-color"]);
const INLINE_CONTEXT: DeclarationContext = {
  isReducedMotion: false,
  hasTrigger: false,
  isInsideKeyframes: false,
  isStartFrame: false,
  isExitState: false,
  siblings: [],
};
const CSS_DECLARATION_TEXT = /[\w-]+\s*:\s*[^;{}\n]+;/;
const CSS_BLOCK_TEXT = /\{\s*[\w-]+\s*:/;
const CSS_AT_RULE_TEXT = /@(?:keyframes|media|apply|custom-variant)\b/;

function toCssProperty(name: string): string {
  if (name.startsWith("--")) return name;
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`).toLowerCase();
}

function looksLikeCss(text: string): boolean {
  return CSS_DECLARATION_TEXT.test(text) || CSS_BLOCK_TEXT.test(text) || CSS_AT_RULE_TEXT.test(text);
}

// Reads `name:` or `name=` right before a literal: an object property or a JSX attribute.
export function readKeyBefore(source: string, code: string, literals: ScriptLiteral[], literal: ScriptLiteral): LiteralKey | null {
  let position = literal.start - 2;
  while (position >= 0 && /\s/.test(code[position])) position--;
  const separator = code[position];
  if (separator !== ":" && separator !== "=") return null;
  if (separator === "=" && "=!<>".includes(code[position - 1] ?? "")) return null;
  position--;
  while (position >= 0 && /\s/.test(code[position])) position--;

  const isQuotedKey = code[position] === '"' || code[position] === "'";
  if (isQuotedKey) {
    const keyLiteral = literals.find((candidate) => candidate.end === position);
    if (!keyLiteral) return null;
    return { name: source.slice(keyLiteral.start, keyLiteral.end), separator, offset: keyLiteral.start - 1 };
  }

  const end = position + 1;
  while (position >= 0 && /[\w$-]/.test(code[position])) position--;
  const name = source.slice(position + 1, end);
  return name ? { name, separator, offset: position + 1 } : null;
}

function isDeclarationKey(key: LiteralKey): boolean {
  const property = toCssProperty(key.name);
  if (key.separator === "=") return COLOUR_ATTRIBUTES.has(property);
  return isCheckedProperty(property);
}

function checkLiteral(source: string, code: string, literals: ScriptLiteral[], literal: ScriptLiteral): RawFlag[] {
  const classFlags = checkClassList(literal.text, literal.start);
  const key = readKeyBefore(source, code, literals, literal);

  if (key?.name === "style" && key.separator === "=") return [...classFlags, ...checkCss(literal.text, literal.start)];
  if (key && isDeclarationKey(key)) {
    const declaration = {
      property: toCssProperty(key.name),
      value: maskCss(literal.text),
      propertyOffset: key.offset,
      valueOffset: literal.start,
    };
    return [...classFlags, ...checkDeclaration(declaration, INLINE_CONTEXT)];
  }
  return looksLikeCss(literal.text) ? [...classFlags, ...checkCss(literal.text, literal.start)] : classFlags;
}

/** Checks JS, TS, JSX or TSX source: class lists, style objects, JSX attributes and CSS-in-JS text. */
export function checkScript(source: string): RawFlag[] {
  const { literals, code } = scanScript(source);
  return literals.flatMap((literal) => checkLiteral(source, code, literals, literal));
}
