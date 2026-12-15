import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { toCssVariables } from "../look/extension-look-tokens";

// The stand-in pages follow the same rule as the elements: every look value is a var(--ext-...) from the tokens file.
const HEX_COLOUR = /(?<![\w.])#[0-9a-fA-F]{3,8}\b/;
const COLOUR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/;
const LENGTH_UNIT = /\b\d*\.?\d+(?:px|pt|em|rem|ex|ch|vh|vw|vmin|vmax|cm|mm|in|pc|svh|dvh|cqw|cqh)\b/;
const VARIABLE_REFERENCE = /var\((--ext-[a-z0-9-]+)\)/g;
const SOURCE = fs.readFileSync(path.join(__dirname, "host-styles.ts"), "utf8");

describe("the stand-in page styles", () => {
  it("hold no hex colour, colour function or length unit", () => {
    expect(SOURCE.match(HEX_COLOUR)).toBeNull();
    expect(SOURCE.match(COLOUR_FUNCTION)).toBeNull();
    expect(SOURCE.match(LENGTH_UNIT)).toBeNull();
  });

  it("refer only to look variables that the tokens file defines", () => {
    const defined = new Set(Object.keys(toCssVariables()));
    const unknown = [...SOURCE.matchAll(VARIABLE_REFERENCE)].map((match) => match[1]).filter((name) => !defined.has(name));
    expect(unknown).toEqual([]);
  });
});
