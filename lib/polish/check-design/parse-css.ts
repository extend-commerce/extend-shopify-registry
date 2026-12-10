export type CssDeclaration = {
  property: string;
  value: string;
  propertyOffset: number;
  valueOffset: number;
};

export type CssStatement = {
  name: string;
  params: string;
  paramsOffset: number;
};

export type CssBlock = {
  atName: string | null;
  prelude: string;
  rawPrelude: string;
  preludeOffset: number;
  declarations: CssDeclaration[];
  statements: CssStatement[];
  children: CssBlock[];
};

const PROPERTY_NAME = /^-{0,2}[\w-]+$/;

function blank(text: string): string {
  return text.replace(/[^\r\n]/g, " ");
}

function findQuoteEnd(text: string, quoteIndex: number): number {
  const quote = text[quoteIndex];
  for (let index = quoteIndex + 1; index < text.length; index++) {
    if (text[index] === "\\") index++;
    else if (text[index] === quote || text[index] === "\n") return index;
  }
  return text.length;
}

/**
 * Blanks comments, string bodies and unquoted url() contents, keeping every offset and
 * line break, so checks never see text a browser would not treat as CSS.
 */
export function maskCss(text: string): string {
  let masked = "";
  let index = 0;
  while (index < text.length) {
    const character = text[index];
    if (text.startsWith("/*", index)) {
      const closeIndex = text.indexOf("*/", index + 2);
      const stop = closeIndex === -1 ? text.length : closeIndex + 2;
      masked += blank(text.slice(index, stop));
      index = stop;
    } else if (character === '"' || character === "'") {
      const closeIndex = findQuoteEnd(text, index);
      masked += character + blank(text.slice(index + 1, closeIndex)) + (text[closeIndex] === character ? character : "");
      index = text[closeIndex] === character ? closeIndex + 1 : closeIndex;
    } else if (text.slice(index, index + 4).toLowerCase() === "url(" && !/^\s*["']/.test(text.slice(index + 4))) {
      const closeIndex = text.indexOf(")", index);
      const stop = closeIndex === -1 ? text.length : closeIndex;
      masked += text.slice(index, index + 4) + blank(text.slice(index + 4, stop));
      index = stop;
    } else {
      masked += character;
      index++;
    }
  }
  return masked;
}

function createBlock(atName: string | null, prelude: string, rawPrelude: string, preludeOffset: number): CssBlock {
  return { atName, prelude, rawPrelude, preludeOffset, declarations: [], statements: [], children: [] };
}

function addStatement(block: CssBlock, masked: string, start: number, end: number, baseOffset: number): void {
  const segment = masked.slice(start, end);
  const text = segment.trim();
  if (!text) return;
  const textStart = start + segment.indexOf(text);

  if (text.startsWith("@")) {
    const nameMatch = /^@([\w-]+)/.exec(text);
    if (!nameMatch) return;
    const params = text.slice(nameMatch[0].length);
    block.statements.push({
      name: nameMatch[1].toLowerCase(),
      params,
      paramsOffset: baseOffset + textStart + nameMatch[0].length,
    });
    return;
  }

  const colonIndex = text.indexOf(":");
  if (colonIndex < 1) return;
  const property = text.slice(0, colonIndex).trim();
  if (!PROPERTY_NAME.test(property)) return;
  const value = text.slice(colonIndex + 1);
  block.declarations.push({
    property: property.toLowerCase(),
    value,
    propertyOffset: baseOffset + textStart,
    valueOffset: baseOffset + textStart + colonIndex + 1,
  });
}

function openBlock(masked: string, raw: string, start: number, end: number, baseOffset: number): CssBlock {
  const segment = masked.slice(start, end);
  const prelude = segment.trim();
  const preludeStart = start + (prelude ? segment.indexOf(prelude) : 0);
  const rawPrelude = raw.slice(preludeStart, preludeStart + prelude.length);
  const atMatch = /^@([\w-]+)/.exec(prelude);
  return createBlock(atMatch ? atMatch[1].toLowerCase() : null, prelude, rawPrelude, baseOffset + preludeStart);
}

/**
 * Reads CSS (including nesting and at-rules) into blocks of declarations and statements.
 * `masked` comes from maskCss; `raw` is the same text and gives selectors with their strings.
 */
export function parseCss(masked: string, raw: string, baseOffset: number): CssBlock {
  const root = createBlock(null, "", "", baseOffset);
  const stack = [root];
  let start = 0;
  let depth = 0;

  for (let index = 0; index < masked.length; index++) {
    const character = masked[index];
    if (character === "(") depth++;
    else if (character === ")") depth = Math.max(0, depth - 1);
    else if (depth === 0 && character === ";") {
      addStatement(stack[stack.length - 1], masked, start, index, baseOffset);
      start = index + 1;
    } else if (depth === 0 && character === "{") {
      const block = openBlock(masked, raw, start, index, baseOffset);
      stack[stack.length - 1].children.push(block);
      stack.push(block);
      start = index + 1;
    } else if (depth === 0 && character === "}") {
      addStatement(stack[stack.length - 1], masked, start, index, baseOffset);
      if (stack.length > 1) stack.pop();
      start = index + 1;
    }
  }
  addStatement(stack[stack.length - 1], masked, start, masked.length, baseOffset);
  return root;
}
