/** One free-text word of a Shopify search query, as the server reads it. */
export interface SearchWord {
  /** The word without its escapes and quotes. */
  text: string;
  /** True when the word ended in an unescaped star, so any word that begins with it matches. */
  isPrefix: boolean;
}

interface Token {
  text: string;
  isPrefix: boolean;
  /** An unquoted `name:value`, a leading `-` or an unquoted AND, OR or NOT. None of these is free text. */
  isSyntax: boolean;
}

const CONNECTIVES = new Set(["AND", "OR", "NOT"]);

function isWhitespace(character: string): boolean {
  return /\s/.test(character);
}

/** Cuts a query into tokens: whitespace separates them, a backslash escapes the next character and double quotes keep one phrase together. */
function readTokens(query: string): Token[] {
  const tokens: Token[] = [];
  let text = "";
  let isQuoted = false;
  let isOpen = false;
  let isPrefix = false;
  let hasFieldName = false;
  let startsWithModifier = false;

  function closeToken(): void {
    if (!isOpen) return;
    const isConnective = !isQuoted && CONNECTIVES.has(text);
    tokens.push({ text, isPrefix, isSyntax: hasFieldName || startsWithModifier || isConnective });
    text = "";
    isQuoted = false;
    isOpen = false;
    isPrefix = false;
    hasFieldName = false;
    startsWithModifier = false;
  }

  let insideQuotes = false;
  for (let index = 0; index < query.length; index += 1) {
    const character = query[index] ?? "";
    if (character === "\\") {
      text += query[index + 1] ?? "";
      isOpen = true;
      isPrefix = false;
      index += 1;
      continue;
    }
    if (character === '"') {
      insideQuotes = !insideQuotes;
      isQuoted = true;
      isOpen = true;
      continue;
    }
    if (insideQuotes) {
      text += character;
      continue;
    }
    if (isWhitespace(character)) {
      closeToken();
      continue;
    }
    if (!isOpen && character === "-") startsWithModifier = true;
    if (character === ":") hasFieldName = true;
    isOpen = true;
    if (character === "*") {
      isPrefix = true;
      continue;
    }
    isPrefix = false;
    text += character;
  }
  closeToken();
  return tokens;
}

/**
 * The free-text words of a query. Field filters such as `status:active`, negations and connectives are left out,
 * so the preview's server matches on what staff typed and nothing else. An escaped colon or star stays part of the word.
 */
export function readSearchWords(query: string): SearchWord[] {
  return readTokens(query)
    .filter((token) => !token.isSyntax && token.text !== "")
    .map(({ text, isPrefix }) => ({ text: text.toLowerCase(), isPrefix }));
}
