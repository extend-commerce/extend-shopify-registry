// CSS named colours. `transparent`, `currentColor` and system colours are left out on purpose:
// they carry no hue, so they are not raw colour values.
const NAMED_COLOURS = new Set(
  (
    "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood " +
    "cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray " +
    "darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen " +
    "darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue " +
    "firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew " +
    "hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan " +
    "lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray " +
    "lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue " +
    "mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred " +
    "midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid " +
    "palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple " +
    "rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue " +
    "slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white " +
    "whitesmoke yellow yellowgreen"
  ).split(" "),
);

const COLOUR_FUNCTION_START = /(^|[^\w-])(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi;
const HEX_COLOUR = /(^|[^\w&])(#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4}))(?![\w-])/gi;
const NAMED_COLOUR_CANDIDATE = /(^|[^\w-])([a-z]+)(?![\w(-])/gi;

export type ColourMatch = { index: number; text: string };

function blank(text: string): string {
  return text.replace(/[^\r\n]/g, " ");
}

function findClosingParenthesis(text: string, openIndex: number): number {
  let depth = 0;
  for (let index = openIndex; index < text.length; index++) {
    if (text[index] === "(") depth++;
    else if (text[index] === ")") {
      depth--;
      if (depth === 0) return index;
    }
  }
  return text.length - 1;
}

function blankUrls(value: string): string {
  return value.replace(/url\([^)]*\)/gi, blank);
}

// `var(--es-text, #333)` is fine: the token wins and the fallback only matters if it is missing.
function blankTokenFallbacks(value: string): string {
  let result = value;
  let searchFrom = 0;
  for (;;) {
    const start = result.toLowerCase().indexOf("var(", searchFrom);
    if (start === -1) return result;
    const end = findClosingParenthesis(result, start + 3);
    const inner = result.slice(start + 4, end);
    const commaIndex = inner.indexOf(",");
    const isTokenWithFallback = inner.trim().startsWith("--es-") && commaIndex !== -1;
    if (isTokenWithFallback) {
      const fallbackStart = start + 4 + commaIndex;
      result = result.slice(0, fallbackStart) + blank(result.slice(fallbackStart, end)) + result.slice(end);
    }
    searchFrom = start + 4;
  }
}

function collectColourFunctions(value: string): { matches: ColourMatch[]; remainder: string } {
  const matches: ColourMatch[] = [];
  let remainder = value;
  for (const call of value.matchAll(COLOUR_FUNCTION_START)) {
    const start = (call.index ?? 0) + call[1].length;
    const end = findClosingParenthesis(value, start + call[2].length);
    const text = value.slice(start, end + 1);
    const isBuiltFromTokens = /var\(/i.test(text);
    if (isBuiltFromTokens) continue;
    matches.push({ index: start, text });
    remainder = remainder.slice(0, start) + blank(text) + remainder.slice(end + 1);
  }
  return { matches, remainder };
}

function collectHexColours(value: string): { matches: ColourMatch[]; remainder: string } {
  const matches: ColourMatch[] = [];
  let remainder = value;
  for (const hex of value.matchAll(HEX_COLOUR)) {
    const start = (hex.index ?? 0) + hex[1].length;
    matches.push({ index: start, text: hex[2] });
    remainder = remainder.slice(0, start) + blank(hex[2]) + remainder.slice(start + hex[2].length);
  }
  return { matches, remainder };
}

function collectNamedColours(value: string): ColourMatch[] {
  const matches: ColourMatch[] = [];
  for (const candidate of value.matchAll(NAMED_COLOUR_CANDIDATE)) {
    if (!NAMED_COLOURS.has(candidate[2].toLowerCase())) continue;
    matches.push({ index: (candidate.index ?? 0) + candidate[1].length, text: candidate[2] });
  }
  return matches;
}

/**
 * Finds hex codes, colour functions and, when `shouldIncludeNamed` is set, named colours.
 * Skips url() contents, `var(--es-*, fallback)` fallbacks and colour functions built from var().
 */
export function findRawColours(value: string, shouldIncludeNamed: boolean): ColourMatch[] {
  const visible = blankTokenFallbacks(blankUrls(value));
  const functions = collectColourFunctions(visible);
  const hexes = collectHexColours(functions.remainder);
  const named = shouldIncludeNamed ? collectNamedColours(hexes.remainder) : [];
  return [...functions.matches, ...hexes.matches, ...named].sort((first, second) => first.index - second.index);
}
