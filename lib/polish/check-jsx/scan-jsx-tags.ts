export type JsxAttribute = {
  name: string;
  /** The raw text after the `=`, quotes or braces included. null for an attribute written with no value. */
  valueText: string | null;
  /** Offset of the attribute name. */
  offset: number;
};

export type JsxTextPart = {
  text: string;
  /** Offset of the first character that is not white space. */
  offset: number;
};

export type JsxExpression = {
  /** The text between the braces, trimmed. */
  text: string;
  /** Offset of the first character after the `{`. */
  offset: number;
};

export type JsxTag = {
  /** The tag name as written. An empty string is a fragment (`<>`). */
  name: string;
  /** Offset of the `<`. */
  offset: number;
  attributes: JsxAttribute[];
  /** True when the tag spreads props (`{...props}`), so any attribute might come from there. */
  hasSpread: boolean;
  parent: JsxTag | null;
  /** Every tag written inside this one, including those inside a `{...}` expression. */
  children: JsxTag[];
  isSelfClosing: boolean;
  /** True when the tag is written inside a `{...}` expression, for example in a ternary or a `.map` callback. */
  isInExpression: boolean;
  /** The text written directly between the tags, one part per run of text. Expressions are not text. */
  textParts: JsxTextPart[];
  /** True when a `{...}` expression is written directly between the tags, for example `{translate("save")}`. */
  hasExpressionChild: boolean;
  /** The `{...}` expressions written directly between the tags, in source order. */
  expressionChildren: JsxExpression[];
  /** `textParts` joined with single spaces. */
  text: string;
};

// Deeper nesting is treated as text, so a hostile file cannot overflow the stack.
const MAXIMUM_DEPTH = 200;
const NAME_START = /[A-Za-z_$]/;
const NAME_CHARACTER = /[\w$.:-]/;
const KEYWORDS_BEFORE_JSX = new Set(["return", "case", "default", "yield", "await", "typeof", "else", "do", "of", "in"]);
const CHARACTERS_BEFORE_JSX = new Set(["(", ",", "=", ":", "?", "&", "|", "!", "{", "[", ";"]);

/**
 * Reads TSX or JSX text and lists every opening tag in source order, with its attributes, parent,
 * position and direct text. It is a scanner, not a JavaScript parser, and adds no dependency.
 *
 * It follows: nested tags, self-closing tags, fragments, text children, string and template
 * literals, comments, and tags inside `{...}` expressions and attribute values, for example
 * `{items.map((item) => <s-text />)}`. A tag found there has `isInExpression` set.
 *
 * It does not follow: imports, variables, spread props (it only notes `hasSpread`), a tag built
 * with `createElement` or `h`, a component that returns tags (the tags inside it are listed where
 * they are written), regular expression literals that contain quotes or braces, TypeScript
 * generics on a tag, or a `<` that follows a name or a closing bracket (read as a comparison).
 * Past 200 levels of nesting, or at a `{` that never closes, it stops reading and returns what it found.
 */
export function scanJsxTags(source: string): JsxTag[] {
  return new JsxTagScanner(source).scan();
}

class JsxTagScanner {
  private readonly tags: JsxTag[] = [];
  private index = 0;
  private depth = 0;
  private isTruncated = false;

  constructor(private readonly source: string) {}

  scan(): JsxTag[] {
    while (this.index < this.source.length) {
      if (this.skipNonCode(null)) continue;
      if (this.source[this.index] === "<" && this.isJsxStart(this.index) && this.readElement(null, false)) continue;
      this.index++;
    }
    return this.tags;
  }

  private stopReading(): void {
    this.isTruncated = true;
    this.index = this.source.length;
  }

  private skipWhitespace(): void {
    while (this.index < this.source.length && /\s/.test(this.source[this.index])) this.index++;
  }

  // Skips a comment, string or template at the index. Returns false when the index is at none of them.
  private skipNonCode(parent: JsxTag | null): boolean {
    const character = this.source[this.index];
    const next = this.source[this.index + 1];
    if (character === "/" && next === "/") this.skipLineComment();
    else if (character === "/" && next === "*") this.skipBlockComment();
    else if (character === '"' || character === "'") this.skipString(character);
    else if (character === "`") this.skipTemplate(parent);
    else return false;
    return true;
  }

  private skipLineComment(): void {
    const lineEnd = this.source.indexOf("\n", this.index);
    this.index = lineEnd === -1 ? this.source.length : lineEnd;
  }

  private skipBlockComment(): void {
    const closeIndex = this.source.indexOf("*/", this.index + 2);
    this.index = closeIndex === -1 ? this.source.length : closeIndex + 2;
  }

  // A JS string ends at its quote or at the line break. A backslash skips the next character.
  private skipString(quote: string): void {
    this.index++;
    while (this.index < this.source.length && this.source[this.index] !== quote && this.source[this.index] !== "\n") {
      this.index += this.source[this.index] === "\\" ? 2 : 1;
    }
    if (this.source[this.index] === quote) this.index++;
  }

  private skipTemplate(parent: JsxTag | null): void {
    this.index++;
    while (this.index < this.source.length && this.source[this.index] !== "`") {
      if (this.source[this.index] === "\\") {
        this.index += 2;
      } else if (this.source[this.index] === "$" && this.source[this.index + 1] === "{") {
        this.index += 2;
        this.readExpression(parent);
      } else {
        this.index++;
      }
    }
    this.index++;
  }

  // In code, a `<` starts a tag only where an expression can start. After a name it is a comparison.
  private isJsxStart(offset: number): boolean {
    if (!this.isChildTagStart(offset)) return false;
    let before = offset - 1;
    while (before >= 0 && /\s/.test(this.source[before])) before--;
    if (before < 0) return true;
    const previous = this.source[before];
    if (previous === ">") return this.source[before - 1] === "=";
    if (CHARACTERS_BEFORE_JSX.has(previous)) return true;
    if (!/[\w$]/.test(previous)) return false;
    let wordStart = before;
    while (wordStart > 0 && /[\w$]/.test(this.source[wordStart - 1])) wordStart--;
    return KEYWORDS_BEFORE_JSX.has(this.source.slice(wordStart, before + 1));
  }

  // In children, a `<` before a name or `>` starts a tag whatever came before it.
  private isChildTagStart(offset: number): boolean {
    const next = this.source[offset + 1];
    return next === ">" || (next !== undefined && NAME_START.test(next));
  }

  // Reads code up to the `}` that closes an expression whose `{` is already consumed.
  private readExpression(parent: JsxTag | null): void {
    this.depth++;
    let braceDepth = 0;
    while (this.index < this.source.length) {
      if (this.skipNonCode(parent)) continue;
      const character = this.source[this.index];
      if (character === "<" && this.isJsxStart(this.index) && this.readElement(parent, true)) continue;
      this.index++;
      if (character === "{") braceDepth++;
      if (character !== "}") continue;
      if (braceDepth === 0) {
        this.depth--;
        return;
      }
      braceDepth--;
    }
    this.stopReading();
    this.depth--;
  }

  private readName(): string {
    const start = this.index;
    if (!NAME_START.test(this.source[this.index] ?? "")) return "";
    while (this.index < this.source.length && NAME_CHARACTER.test(this.source[this.index])) this.index++;
    return this.source.slice(start, this.index);
  }

  // Returns the raw text of the value after `=`, or null when it is not a string or a `{...}` expression.
  private readAttributeValue(tag: JsxTag): string | null {
    const start = this.index;
    const character = this.source[this.index];
    if (character === '"' || character === "'") {
      const closeIndex = this.source.indexOf(character, this.index + 1);
      if (closeIndex === -1) return null;
      this.index = closeIndex + 1;
    } else if (character === "{") {
      this.index++;
      this.readExpression(tag);
    } else {
      return null;
    }
    return this.source.slice(start, this.index);
  }

  // Returns false when the text is not an attribute, so the caller can give up on the whole tag.
  private readAttribute(tag: JsxTag): boolean {
    if (this.source[this.index] === "{") {
      this.index++;
      this.readExpression(tag);
      tag.hasSpread = true;
      return true;
    }
    const offset = this.index;
    const name = this.readName();
    if (name === "") return false;
    this.skipWhitespace();
    if (this.source[this.index] !== "=") {
      tag.attributes.push({ name, valueText: null, offset });
      return true;
    }
    this.index++;
    this.skipWhitespace();
    const valueText = this.readAttributeValue(tag);
    if (valueText === null) return false;
    tag.attributes.push({ name, valueText, offset });
    return true;
  }

  // Returns true when the opening tag was read. The index is then after its `>` or `/>`.
  private readOpeningTag(tag: JsxTag): boolean {
    while (this.index < this.source.length) {
      this.skipWhitespace();
      if (this.source.startsWith("/>", this.index)) {
        tag.isSelfClosing = true;
        this.index += 2;
        return true;
      }
      if (this.source[this.index] === ">") {
        this.index++;
        return true;
      }
      if (!this.readAttribute(tag)) return false;
    }
    return false;
  }

  private addTextPart(tag: JsxTag, from: number, to: number): void {
    const rawText = this.source.slice(from, to);
    const trimmed = rawText.trim();
    if (trimmed === "") return;
    tag.textParts.push({ text: trimmed, offset: from + rawText.length - rawText.trimStart().length });
  }

  private addExpressionChild(tag: JsxTag, from: number, to: number): void {
    const rawText = this.source.slice(from, Math.max(from, to));
    tag.expressionChildren.push({ text: rawText.trim(), offset: from });
  }

  private readChildren(tag: JsxTag): void {
    let textStart = this.index;
    while (this.index < this.source.length) {
      const character = this.source[this.index];
      if (character === "{") {
        this.addTextPart(tag, textStart, this.index);
        tag.hasExpressionChild = true;
        this.index++;
        const expressionStart = this.index;
        this.readExpression(tag);
        this.addExpressionChild(tag, expressionStart, this.index - 1);
        textStart = this.index;
      } else if (this.source.startsWith("</", this.index)) {
        this.addTextPart(tag, textStart, this.index);
        const closeIndex = this.source.indexOf(">", this.index);
        this.index = closeIndex === -1 ? this.source.length : closeIndex + 1;
        return;
      } else if (character === "<" && this.isChildTagStart(this.index)) {
        this.addTextPart(tag, textStart, this.index);
        if (!this.readElement(tag, false)) this.index++;
        textStart = this.index;
      } else {
        this.index++;
      }
    }
    this.addTextPart(tag, textStart, this.index);
  }

  // Reads the element at the `<`. Returns false, with the index back at the `<`, when it is not a tag.
  private readElement(parent: JsxTag | null, isInExpression: boolean): boolean {
    if (this.depth >= MAXIMUM_DEPTH) return false;
    const start = this.index;
    const tagCount = this.tags.length;
    this.index++;
    const tag: JsxTag = {
      name: this.readName(),
      offset: start,
      attributes: [],
      hasSpread: false,
      parent,
      children: [],
      isSelfClosing: false,
      isInExpression,
      textParts: [],
      hasExpressionChild: false,
      expressionChildren: [],
      text: "",
    };
    const isFragment = tag.name === "" && this.source[this.index] === ">";
    if (tag.name === "" && !isFragment) {
      this.index = start;
      return false;
    }
    this.tags.push(tag);
    parent?.children.push(tag);
    this.depth++;
    if (isFragment) this.index++;
    const isOpened = isFragment || this.readOpeningTag(tag);
    if (isOpened && !tag.isSelfClosing) this.readChildren(tag);
    this.depth--;
    if (!isOpened && !this.isTruncated) {
      this.tags.length = tagCount;
      if (parent?.children.at(-1) === tag) parent.children.pop();
      this.index = start;
      return false;
    }
    tag.text = tag.textParts.map((part) => part.text).join(" ").replace(/\s+/g, " ");
    return true;
  }
}

export function findAttribute(tag: JsxTag, name: string): JsxAttribute | undefined {
  return tag.attributes.find((attribute) => attribute.name === name);
}

const PLAIN_STRING_VALUE = /^(?:"([^"]*)"|'([^']*)'|\{\s*(?:"([^"]*)"|'([^']*)'|`([^`$]*)`)\s*\})$/;

/**
 * The text of an attribute whose value is a plain string: `name="x"`, `name='x'` or `name={"x"}`.
 * Returns null when the attribute is missing, has no value or holds anything else, such as a variable.
 */
export function readAttributeString(tag: JsxTag, name: string): string | null {
  const valueText = findAttribute(tag, name)?.valueText;
  if (valueText === undefined || valueText === null) return null;
  const match = PLAIN_STRING_VALUE.exec(valueText);
  if (!match) return null;
  return match.slice(1).find((group) => group !== undefined) ?? null;
}
