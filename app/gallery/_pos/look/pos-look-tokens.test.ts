import { describe, expect, it } from "vitest";

import manifest from "./screenshots-manifest.json";
import {
  CALIBRATION,
  DARK_LOOK_TOKENS,
  DEFAULT_LOOK_MODE,
  listGuessedTokens,
  MODE_INDEPENDENT_COLORS,
  parseLookMode,
  POS_LOOK_TOKENS,
  resolveLookTokens,
  screenshotPath,
  toCssValue,
  toCssVariableName,
  toCssVariables,
  type LookToken,
} from "./pos-look-tokens";

const ALL_TOKENS = Object.entries(POS_LOOK_TOKENS) as [string, LookToken][];
const MANIFEST_PATHS = manifest.screenshots.map((screenshot) => screenshot.path);
const DARK_TOKENS = Object.entries(DARK_LOOK_TOKENS) as [string, LookToken][];
const COLOR_TOKEN_NAMES = ALL_TOKENS.map(([name]) => name).filter((name) => name.startsWith("color."));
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
    const used = new Set([...ALL_TOKENS, ...DARK_TOKENS].filter(([, token]) => token.basis === "measured").map(([, token]) => token.source));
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

describe("the dark palette", () => {
  it("gives every colour a dark value or says that it is the same in both modes", () => {
    const covered = new Set([...DARK_TOKENS.map(([name]) => name), ...MODE_INDEPENDENT_COLORS]);
    expect(COLOR_TOKEN_NAMES.filter((name) => !covered.has(name))).toEqual([]);
    expect(MODE_INDEPENDENT_COLORS.filter((name) => name in DARK_LOOK_TOKENS)).toEqual([]);
  });

  it("overrides only tokens that exist", () => {
    expect(DARK_TOKENS.map(([name]) => name).filter((name) => !(name in POS_LOOK_TOKENS))).toEqual([]);
  });

  it("names a manifest image for every measured dark value, and a source for every guess", () => {
    const missing = DARK_TOKENS.filter(([, token]) => token.basis === "measured" && !MANIFEST_PATHS.includes(token.source));
    expect(missing.map(([name, token]) => `${name}: ${token.source}`)).toEqual([]);
    expect(DARK_TOKENS.filter(([, token]) => token.basis === "device" || token.source.trim() === "")).toEqual([]);
  });

  it("holds the colours of Shopify's dark iPad screens", () => {
    const dark = resolveLookTokens("dark");
    expect(["color.host-page", "color.host-panel", "color.surface", "color.host-control", "color.action", "color.link"].map((name) => dark[name]?.value)).toEqual(["#050506", "#101114", "#191b1f", "#202227", "#004dff", "#008fff"]);
    expect(["color.host-page", "color.host-panel", "color.surface"].every((name) => dark[name]?.basis === "measured")).toBe(true);
  });

  it("leaves the light palette as it was and changes only colours and the toast in dark", () => {
    const light = resolveLookTokens("light");
    const dark = resolveLookTokens("dark");
    expect(light["color.surface"]?.value).toBe("#fcfcfd");
    const changed = Object.keys(light).filter((name) => light[name]?.value !== dark[name]?.value);
    expect(changed.every((name) => name.startsWith("color.") || name.startsWith("toast."))).toBe(true);
    expect(changed).toContain("color.text");
    expect(MODE_INDEPENDENT_COLORS.filter((name) => changed.includes(name))).toEqual([]);
  });

  it("writes the dark values as CSS variables with the same names as the light ones", () => {
    const lightVariables = toCssVariables(POS_LOOK_TOKENS, "light");
    const darkVariables = toCssVariables(POS_LOOK_TOKENS, "dark");
    expect(Object.keys(darkVariables)).toEqual(Object.keys(lightVariables));
    expect(darkVariables["--pos-color-surface"]).toBe("#191b1f");
    expect(darkVariables["--pos-space-base"]).toBe("16px");
  });

  it("starts in dark mode and reads only light and dark", () => {
    expect(DEFAULT_LOOK_MODE).toBe("dark");
    expect([parseLookMode("light"), parseLookMode("dark"), parseLookMode("sepia"), parseLookMode(undefined)]).toEqual(["light", "dark", "dark", "dark"]);
  });
});

describe("the iPad geometry", () => {
  it("is a 4 to 3 screen, like the screens in Shopify's images", () => {
    const width = POS_LOOK_TOKENS["device.ipad-width"].value;
    const height = POS_LOOK_TOKENS["device.ipad-height"].value;
    expect(Number(width) / Number(height)).toBeCloseTo(4 / 3, 3);
  });

  it("holds the host chrome's measured sizes, each from one of the full iPad screenshots", () => {
    const hostTokens = ALL_TOKENS.filter(([name]) => name.startsWith("size.host-") || name.startsWith("radius.host-")).filter(([, token]) => token.basis === "measured");
    expect(hostTokens.length).toBeGreaterThan(15);
    const screens = ["smart-grid.png", "customer-details-block.png", "cart-lineitem-action.png", "post-purchase-action.png"].map(screenshotPath);
    expect(hostTokens.filter(([, token]) => !screens.includes(token.source)).map(([name]) => name)).toEqual([]);
  });

  it("puts the s-page content 16 points in, as the cart line screen does", () => {
    expect(POS_LOOK_TOKENS["size.page-content-padding"]).toMatchObject({ value: 16, basis: "measured", source: screenshotPath("cart-lineitem-action.png") });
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
