import { describe, expect, it } from "vitest";

import manifest from "./screenshots-manifest.json";
import {
  CALIBRATION,
  listGuessedTokens,
  POS_LOOK_TOKENS,
  screenshotPath,
  toCssValue,
  toCssVariableName,
  toCssVariables,
  type LookToken,
} from "./pos-look-tokens";

const ALL_TOKENS = Object.entries(POS_LOOK_TOKENS) as [string, LookToken][];
const MANIFEST_PATHS = manifest.screenshots.map((screenshot) => screenshot.path);
const BLOB_SHA = /^[0-9a-f]{40}$/;

describe("the look tokens", () => {
  it("gives every token a basis and a source that says where it came from", () => {
    const unsourced = ALL_TOKENS.filter(([, token]) => !["measured", "guessed", "device"].includes(token.basis) || token.source.trim() === "");
    expect(unsourced.map(([name]) => name)).toEqual([]);
  });

  it("names a manifest image for every measured token", () => {
    const missing = ALL_TOKENS.filter(([, token]) => token.basis === "measured" && !MANIFEST_PATHS.includes(token.source));
    expect(missing.map(([name, token]) => `${name}: ${token.source}`)).toEqual([]);
  });

  it("lists in the manifest only images that a measured token uses", () => {
    const used = new Set(ALL_TOKENS.filter(([, token]) => token.basis === "measured").map(([, token]) => token.source));
    expect(MANIFEST_PATHS.filter((path) => !used.has(path))).toEqual([]);
  });

  it("starts with no device calibration and no device tokens", () => {
    expect(CALIBRATION).toEqual({ device: "none", date: null });
    expect(ALL_TOKENS.filter(([, token]) => token.basis === "device")).toEqual([]);
  });

  it("holds the spacing scale as guesses, anchored only at small and base", () => {
    const space = ALL_TOKENS.filter(([name]) => name.startsWith("space."));
    expect(space).toHaveLength(13);
    expect(space.every(([, token]) => token.basis === "guessed")).toBe(true);
    expect([POS_LOOK_TOKENS["space.small"].value, POS_LOOK_TOKENS["space.base"].value]).toEqual([8, 16]);
  });

  it("holds the type sizes, the toast look, the loading animation, the grid, the modal frames and the device sizes as guesses", () => {
    const prefixes = ["font.size-", "font.weight-", "font.family", "toast.", "motion.", "state.", "grid.", "modal.", "device."];
    const unguessed = ALL_TOKENS.filter(([name, token]) => prefixes.some((prefix) => name.startsWith(prefix)) && token.basis !== "guessed");
    expect(unguessed.map(([name]) => name)).toEqual([]);
  });

  it("keeps the palette Shopify's component screenshots show", () => {
    expect(Object.fromEntries(["color.text", "color.action", "color.link", "color.border", "color.critical-text"].map((name) => [name, POS_LOOK_TOKENS[name as keyof typeof POS_LOOK_TOKENS].value]))).toEqual({
      "color.text": "#050506",
      "color.action": "#004dff",
      "color.link": "#003dca",
      "color.border": "#e0e2e6",
      "color.critical-text": "#ce2717",
    });
  });
});

describe("the screenshot manifest", () => {
  it("pins one commit and lists each image once with its blob SHA", () => {
    expect(manifest.commit).toMatch(BLOB_SHA);
    expect(manifest.screenshots.every((screenshot) => BLOB_SHA.test(screenshot.sha))).toBe(true);
    expect(new Set(MANIFEST_PATHS).size).toBe(MANIFEST_PATHS.length);
  });

  it("points every image at the point-of-sale screenshot folder", () => {
    expect(MANIFEST_PATHS.every((path) => path === screenshotPath(path.split("/").at(-1) ?? ""))).toBe(true);
  });
});

describe("toCssVariables", () => {
  it("writes numbers as pixels and leaves strings as they are", () => {
    const variables = toCssVariables();
    expect(variables["--pos-space-base"]).toBe("16px");
    expect(variables["--pos-color-action"]).toBe("#004dff");
    expect(variables["--pos-font-weight-strong"]).toBe("600");
  });

  it("gives every token one variable, named from its dotted name", () => {
    expect(Object.keys(toCssVariables())).toHaveLength(ALL_TOKENS.length);
    expect(toCssVariableName("size.card-header-height")).toBe("--pos-size-card-header-height");
    expect(toCssValue(8)).toBe("8px");
  });
});

describe("listGuessedTokens", () => {
  it("returns only the guesses, each with its name and token", () => {
    const guessed = listGuessedTokens();
    expect(guessed.length).toBeGreaterThan(0);
    expect(guessed.every(({ token }) => token.basis === "guessed")).toBe(true);
    expect(guessed.map(({ name }) => name)).toContain("space.large");
    expect(guessed.map(({ name }) => name)).not.toContain("color.text");
  });

  it("reads the tokens it is given", () => {
    const tokens: Record<string, LookToken> = {
      one: { value: 1, basis: "guessed", source: "a" },
      two: { value: 2, basis: "measured", source: "b" },
    };
    expect(listGuessedTokens(tokens).map(({ name }) => name)).toEqual(["one"]);
  });
});
