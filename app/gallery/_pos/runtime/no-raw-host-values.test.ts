import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { toCssVariables } from "../look/pos-look-tokens";

// The host chrome follows the same rule as the elements: every look value is a var(--pos-...) from the tokens file.
const HEX_COLOUR = /(?<![\w.])#[0-9a-fA-F]{3,8}\b/;
const COLOUR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/;
const LENGTH_UNIT = /\b\d*\.?\d+(?:px|pt|em|rem|ex|ch|vh|vw|vmin|vmax|cm|mm|in|pc|svh|dvh|cqw|cqh)\b/;
const VARIABLE_REFERENCE = /var\((--pos-[a-z0-9-]+)\)/g;
const STYLE_FILES = ["host-styles.ts"];

describe("the host chrome styles", () => {
  it.each(STYLE_FILES)("%s holds no hex colour, colour function or length unit", (file) => {
    const source = fs.readFileSync(path.join(__dirname, file), "utf8");
    expect(source.match(HEX_COLOUR)).toBeNull();
    expect(source.match(COLOUR_FUNCTION)).toBeNull();
    expect(source.match(LENGTH_UNIT)).toBeNull();
  });

  it("refers only to look variables that the tokens file defines", () => {
    const defined = new Set(Object.keys(toCssVariables()));
    const source = fs.readFileSync(path.join(__dirname, "host-styles.ts"), "utf8");
    const unknown = [...source.matchAll(VARIABLE_REFERENCE)].map((match) => match[1]).filter((name) => !defined.has(name));
    expect(unknown).toEqual([]);
  });
});
