import { describe, expect, it } from "vitest";

import { EXTENSION_LOOK_TOKENS, toCssValue, toCssVariableName, type LookToken } from "./extension-look-tokens";

const TOKENS = Object.entries(EXTENSION_LOOK_TOKENS) as [string, LookToken][];
const IMAGE_PIXELS = /^(\d+(?:\.\d+)?) image pixels/;

describe("the extension look tokens", () => {
  it("gives every token a basis and a source", () => {
    const unsourced = TOKENS.filter(([, token]) => !["measured", "derived", "guessed"].includes(token.basis) || token.source.trim() === "");
    expect(unsourced.map(([name]) => name)).toEqual([]);
  });

  it("halves the image pixels of every derived length", () => {
    const derived = TOKENS.filter(([, token]) => token.basis === "derived");
    expect(derived.length).toBeGreaterThan(0);
    const wrong = derived.filter(([, token]) => {
      const pixels = IMAGE_PIXELS.exec(token.note ?? "");
      return pixels === null || typeof token.value !== "number" || token.value * 2 !== Number(pixels[1]);
    });
    expect(wrong.map(([name]) => name)).toEqual([]);
  });

  it("keeps the App Home spacing scale as guesses", () => {
    expect(EXTENSION_LOOK_TOKENS["space.small-500"].value).toBe(2);
    expect(EXTENSION_LOOK_TOKENS["space.small"].value).toBe(12);
    expect(EXTENSION_LOOK_TOKENS["space.base"].value).toBe(16);
    expect(EXTENSION_LOOK_TOKENS["space.large"].value).toBe(20);
    expect(EXTENSION_LOOK_TOKENS["space.large-500"].value).toBe(48);
    expect(TOKENS.filter(([name]) => name.startsWith("space.")).every(([, token]) => token.basis === "guessed")).toBe(true);
  });

  it("keeps the measured checkout colours", () => {
    expect(EXTENSION_LOOK_TOKENS["color.action"].value).toBe("#005bd3");
    expect(EXTENSION_LOOK_TOKENS["color.text"].value).toBe("#1c1c1c");
  });

  it("draws a secondary button with no fill of its own and a thin grey border, as Shopify's images show", () => {
    expect(EXTENSION_LOOK_TOKENS["color.button-secondary-fill"]).toMatchObject({ value: "transparent", basis: "measured" });
    expect(EXTENSION_LOOK_TOKENS["color.button-secondary-border"]).toMatchObject({ value: "#dedede", basis: "measured" });
    expect(EXTENSION_LOOK_TOKENS["size.button-border"]).toMatchObject({ value: 1, basis: "derived" });
  });

  it("does not call the page behind a button the button's fill", () => {
    expect(EXTENSION_LOOK_TOKENS["color.secondary-fill"].basis).toBe("guessed");
  });

  it("writes a number as pixels and leaves a colour as it is", () => {
    expect(toCssValue(16)).toBe("16px");
    expect(toCssValue("#005bd3")).toBe("#005bd3");
    expect(toCssVariableName("color.action")).toBe("--ext-color-action");
    expect(toCssVariableName("space.small-100")).toBe("--ext-space-small-100");
  });
});
