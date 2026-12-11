export type ScriptLiteral = {
  /** Offset of the first character inside the quotes. */
  start: number;
  /** Offset just after the last character inside the quotes. */
  end: number;
  /** The text between the quotes. Template expressions are blanked to spaces, so offsets still line up. */
  text: string;
};

export type ScriptScan = {
  literals: ScriptLiteral[];
  /** The source with comments and literal bodies blanked. Quotes stay, so the shape of the code is readable. */
  code: string;
};

const LETTER_OR_DIGIT = /[A-Za-z0-9]/;

function blankedText(text: string): string {
  return text.replace(/[^\n]/g, " ");
}

/**
 * Finds the string and template literals in JS, TS, JSX or TSX source and blanks comments.
 * It is a scanner, not a parser: it does not know regex literals or JSX text, so it treats a
 * quote that follows a letter (an apostrophe in JSX text) as plain text and ends any other
 * single-line string at the line break.
 */
export function scanScript(source: string): ScriptScan {
  const literals: ScriptLiteral[] = [];
  const code = source.split("");
  let index = 0;

  const blank = (from: number, to: number): void => {
    for (let position = from; position < to; position++) {
      if (code[position] !== "\n" && code[position] !== "\r") code[position] = " ";
    }
  };

  const previousSignificantCharacter = (): string => {
    for (let position = index - 1; position >= 0; position--) {
      if (!/\s/.test(code[position])) return code[position];
    }
    return "";
  };

  const skipLineComment = (): void => {
    const lineEnd = source.indexOf("\n", index);
    const stop = lineEnd === -1 ? source.length : lineEnd;
    blank(index, stop);
    index = stop;
  };

  const skipBlockComment = (): void => {
    const closeIndex = source.indexOf("*/", index + 2);
    const stop = closeIndex === -1 ? source.length : closeIndex + 2;
    blank(index, stop);
    index = stop;
  };

  // A JSX attribute string may span lines. A JS string may not.
  const readQuoted = (quote: string): void => {
    const canSpanLines = quote === '"' && previousSignificantCharacter() === "=";
    const start = index + 1;
    let position = start;
    while (position < source.length) {
      const character = source[position];
      if (character === "\\") position += 2;
      else if (character === quote || (character === "\n" && !canSpanLines)) break;
      else position++;
    }
    const end = Math.min(position, source.length);
    literals.push({ start, end, text: source.slice(start, end) });
    blank(start, end);
    index = source[end] === quote ? end + 1 : end;
  };

  const readTemplate = (): void => {
    const start = index + 1;
    const textParts: string[] = [];
    let textFrom = start;
    let position = start;
    let segmentStart = start;
    while (position < source.length && source[position] !== "`") {
      if (source[position] === "\\") {
        position += 2;
      } else if (source[position] === "$" && source[position + 1] === "{") {
        blank(segmentStart, position);
        index = position + 2;
        scanCode(true);
        const expressionEnd = Math.min(index, source.length - 1) + 1;
        textParts.push(source.slice(textFrom, position), blankedText(source.slice(position, expressionEnd)));
        textFrom = expressionEnd;
        position = index + 1;
        segmentStart = position;
      } else {
        position++;
      }
    }
    const end = Math.min(position, source.length);
    blank(segmentStart, end);
    textParts.push(source.slice(textFrom, end));
    literals.push({ start, end, text: textParts.join("") });
    index = source[end] === "`" ? end + 1 : end;
  };

  const scanCode = (isInsideTemplateExpression: boolean): void => {
    let braceDepth = 0;
    while (index < source.length) {
      const character = source[index];
      const next = source[index + 1];
      if (character === "/" && next === "/") skipLineComment();
      else if (character === "/" && next === "*") skipBlockComment();
      else if (character === "`") readTemplate();
      else if (character === '"' || character === "'") {
        const isApostrophe = index > 0 && LETTER_OR_DIGIT.test(source[index - 1]);
        if (isApostrophe) index++;
        else readQuoted(character);
      } else if (character === "{") {
        braceDepth++;
        index++;
      } else if (character === "}") {
        if (isInsideTemplateExpression && braceDepth === 0) return;
        braceDepth--;
        index++;
      } else {
        index++;
      }
    }
  };

  scanCode(false);
  return { literals, code: code.join("") };
}
