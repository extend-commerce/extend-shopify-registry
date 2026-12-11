import ts from "typescript";

import { type CopyString } from "../copy-check/types";

export type TemplateSourceFile = { target: string; content: string };

type CopyRole = NonNullable<CopyString["role"]>;

const ATTRIBUTE_ROLES: Record<string, CopyRole> = {
  heading: "heading",
  subheading: "body",
  details: "body",
  label: "label",
  accessibilityLabel: "label",
  alt: "label",
  placeholder: "placeholder",
  error: "error",
};

const BUTTON_TAGS = new Set(["s-button", "s-clickable-chip"]);
const RUNNING_TEXT_TAGS = new Set(["s-text", "s-paragraph"]);
const LABEL_TAGS = new Set(["s-badge", "s-option", "s-choice", "s-table-header", "s-tooltip"]);
const HEADING_TAGS = new Set(["s-heading", "h1", "h2", "h3"]);
// In plain TypeScript, a capitalised phrase is visible copy: labels, "Not set". Lower-case strings are codes and keys.
const VISIBLE_PHRASE = /^[A-Z][a-z]/;

function isWhitespaceOnly(text: string): boolean {
  return text.trim() === "";
}

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function readTagName(node: ts.Node): string | undefined {
  if (ts.isJsxElement(node)) return node.openingElement.tagName.getText();
  if (ts.isJsxSelfClosingElement(node)) return node.tagName.getText();
  return undefined;
}

function hasSlot(node: ts.Node, slotName: string): boolean {
  const opening = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : undefined;
  return (
    opening?.attributes.properties.some(
      (attribute) =>
        ts.isJsxAttribute(attribute) &&
        attribute.name.getText() === "slot" &&
        attribute.initializer !== undefined &&
        ts.isStringLiteral(attribute.initializer) &&
        attribute.initializer.text === slotName,
    ) ?? false
  );
}

function isInsideRunningText(node: ts.Node): boolean {
  for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
    const tagName = readTagName(ancestor);
    if (tagName && RUNNING_TEXT_TAGS.has(tagName)) return true;
  }
  return false;
}

// A link is a button label, unless it names where you came from (a breadcrumb) or sits inside a sentence.
// Those are nouns, and the rule that button labels start with a verb is not about them.
function readRoleOfLinkText(element: ts.Node): CopyRole {
  return hasSlot(element, "breadcrumb-actions") || isInsideRunningText(element) ? "label" : "button";
}

function readRoleOfText(element: ts.Node): CopyRole {
  const tagName = readTagName(element);
  if (tagName === "s-link") return readRoleOfLinkText(element);
  if (tagName && BUTTON_TAGS.has(tagName)) return "button";
  if (tagName && HEADING_TAGS.has(tagName)) return "heading";
  if (tagName && LABEL_TAGS.has(tagName)) return "label";
  return "body";
}

/** The text a template literal shows, with each `${…}` kept as written so the copy check can mask it. */
function readTemplateText(template: ts.TemplateExpression): string {
  const spans = template.templateSpans.map((span) => `\${${span.expression.getText()}}${span.literal.text}`);
  return `${template.head.text}${spans.join("")}`;
}

function readStringValues(expression: ts.Expression): string[] {
  if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) return [expression.text];
  if (ts.isTemplateExpression(expression)) return [readTemplateText(expression)];
  if (ts.isParenthesizedExpression(expression)) return readStringValues(expression.expression);
  if (ts.isConditionalExpression(expression)) {
    return [...readStringValues(expression.whenTrue), ...readStringValues(expression.whenFalse)];
  }
  if (ts.isBinaryExpression(expression)) {
    const kind = expression.operatorToken.kind;
    const isLogical =
      kind === ts.SyntaxKind.AmpersandAmpersandToken ||
      kind === ts.SyntaxKind.BarBarToken ||
      kind === ts.SyntaxKind.QuestionQuestionToken;
    return isLogical ? readStringValues(expression.right) : [];
  }
  return [];
}

function readAttributeStrings(attribute: ts.JsxAttribute): string[] {
  const initializer = attribute.initializer;
  if (!initializer) return [];
  if (ts.isStringLiteral(initializer)) return [initializer.text];
  if (ts.isJsxExpression(initializer) && initializer.expression) return readStringValues(initializer.expression);
  return [];
}

function isToastCall(node: ts.CallExpression): boolean {
  return /\btoast\.show$/.test(node.expression.getText());
}

const EQUALITY_TOKENS = new Set([
  ts.SyntaxKind.EqualsEqualsToken,
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsToken,
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
]);

function isInsideJsx(node: ts.Node): boolean {
  for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
    if (ts.isJsxElement(ancestor) || ts.isJsxSelfClosingElement(ancestor) || ts.isJsxFragment(ancestor)) return true;
  }
  return false;
}

function isComparedOrImported(node: ts.StringLiteral): boolean {
  const parent = node.parent;
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent) || ts.isLiteralTypeNode(parent)) return true;
  if (ts.isCaseClause(parent)) return true;
  return ts.isBinaryExpression(parent) && EQUALITY_TOKENS.has(parent.operatorToken.kind);
}

function isPlainTypeScriptPhrase(node: ts.StringLiteral): boolean {
  return VISIBLE_PHRASE.test(node.text) && !isInsideJsx(node) && !isComparedOrImported(node);
}

// A string assigned to something named for errors, such as `errors.name = "Enter a name"`, is an error message.
function readPlainTypeScriptRole(node: ts.StringLiteral): CopyRole {
  const parent = node.parent;
  const isErrorAssignment =
    ts.isBinaryExpression(parent) &&
    parent.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
    /error/i.test(parent.left.getText());
  return isErrorAssignment ? "error" : "label";
}

function collectFromFile(file: TemplateSourceFile): CopyString[] {
  const source = ts.createSourceFile(file.target, file.content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: CopyString[] = [];
  const add = (text: string, role: CopyRole): void => {
    const collapsed = collapseWhitespace(text);
    if (collapsed !== "") found.push({ text: collapsed, role });
  };

  function visit(node: ts.Node): void {
    if (ts.isJsxAttribute(node)) {
      const role = ATTRIBUTE_ROLES[node.name.getText()];
      if (role) readAttributeStrings(node).forEach((text) => add(text, role));
    } else if (ts.isJsxText(node)) {
      if (!isWhitespaceOnly(node.text)) add(node.text, readRoleOfText(node.parent));
    } else if (ts.isJsxExpression(node) && node.expression && !ts.isJsxAttribute(node.parent)) {
      readStringValues(node.expression).forEach((text) => add(text, readRoleOfText(node.parent)));
    } else if (ts.isCallExpression(node) && isToastCall(node) && node.arguments[0]) {
      readStringValues(node.arguments[0]).forEach((text) => add(text, "toast"));
    } else if (ts.isStringLiteral(node) && isPlainTypeScriptPhrase(node)) {
      add(node.text, readPlainTypeScriptRole(node));
    }
    ts.forEachChild(node, visit);
  }

  visit(source);
  return found;
}

function removeDuplicates(strings: CopyString[]): CopyString[] {
  const seen = new Set<string>();
  return strings.filter((string) => {
    const key = `${string.role}|${string.text}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Reads the text a merchant sees from a template's own code: JSX text, copy attributes, toast
 * messages and capitalised phrases in plain TypeScript. Reading the code itself means the copy
 * check cannot drift from what the template shows.
 */
export function extractTemplateCopy(files: readonly TemplateSourceFile[]): CopyString[] {
  return removeDuplicates(files.flatMap(collectFromFile));
}
