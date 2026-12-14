import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { toCssVariables } from "../look/extension-look-tokens";

const ELEMENT_DIRECTORY = __dirname;
const HEX_COLOUR = /(?<![\w.])#[0-9a-fA-F]{3,8}\b/;
const COLOUR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/;
const LENGTH_UNIT = /\b\d*\.?\d+(?:px|pt|em|rem|ex|ch|vh|vw|vmin|vmax|cm|mm|in|pc|svh|dvh|cqw|cqh)\b/;
const VARIABLE_REFERENCE = /var\((--ext-[a-z0-9-]+)\)/g;
const SPACE_KEYWORDS = ["small-500", "small-400", "small-300", "small-200", "small-100", "small", "base", "large", "large-100", "large-200", "large-300", "large-400", "large-500"];

function listElementFiles(): string[] {
  return fs
    .readdirSync(ELEMENT_DIRECTORY)
    .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
    .map((file) => path.join(ELEMENT_DIRECTORY, file));
}

describe("the extension element files", () => {
  const files = listElementFiles();

  it("scans the element files", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each(files.map((file) => [path.basename(file), fs.readFileSync(file, "utf8")] as const))("%s holds no hex colour, colour function or length unit", (_name, source) => {
    expect(source.match(HEX_COLOUR)).toBeNull();
    expect(source.match(COLOUR_FUNCTION)).toBeNull();
    expect(source.match(LENGTH_UNIT)).toBeNull();
  });

  it("refers only to look variables that the tokens file defines", () => {
    const defined = new Set(Object.keys(toCssVariables()));
    const unknown = files.flatMap((file) => [...fs.readFileSync(file, "utf8").matchAll(VARIABLE_REFERENCE)].map((match) => `${path.basename(file)}: ${match[1]}`)).filter((reference) => !defined.has(reference.split(": ")[1]));
    expect(unknown).toEqual([]);
  });

  it("has a spacing token for every spacing keyword the elements can write", () => {
    const defined = new Set(Object.keys(toCssVariables()));
    expect(SPACE_KEYWORDS.filter((keyword) => !defined.has(`--ext-space-${keyword}`))).toEqual([]);
  });
});

describe("the scan", () => {
  it("catches a hex colour, a colour function and a length unit", () => {
    expect(HEX_COLOUR.test("color: #005bd3")).toBe(true);
    expect(HEX_COLOUR.test("this.#addFeature")).toBe(false);
    expect(COLOUR_FUNCTION.test("background: rgba(0, 0, 0, 0.1)")).toBe(true);
    expect(LENGTH_UNIT.test("padding: 12px")).toBe(true);
    expect(LENGTH_UNIT.test("inline-size: 100%")).toBe(false);
  });
});
