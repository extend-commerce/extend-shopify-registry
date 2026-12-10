import { describe, expect, it } from "vitest";

import {
  extractColorTokens,
  readBuildHash,
  toRegistryTokenName,
} from "./extract-tokens-core.mjs";

const COMMIT = "6e07695bfa8765fc73c4746c2293f0c95dc489e1";
const BASE_SELECTOR = ":root{";
const ADMIN_NEXT_SELECTOR =
  ".p-partial-theme-admin-next,.p-partial-theme-admin-next-light,::part(p-partial-theme-admin-next),::part(p-partial-theme-admin-next-light),:root.p-partial-theme-admin-next,:root.p-partial-theme-admin-next-light{";

function buildBundle({ base, adminNext, usage = "", banner = `/*!${COMMIT}*/` }) {
  return `${banner}!function(){}();x{a:b}${BASE_SELECTOR}${base}}${ADMIN_NEXT_SELECTOR}${adminNext}}.rule{${usage}}`;
}

function declareManyColors(count) {
  const declarations = [];
  const references = [];
  for (let index = 0; index < count; index++) {
    declarations.push(`--p-color-filler-${index}-6e076:#00000${index % 10}`);
    references.push(`color:var(--p-color-filler-${index}-6e076)`);
  }
  return { declarations: declarations.join(";"), references: references.join(";") };
}

describe("readBuildHash", () => {
  it("takes the first five characters of the commit in the banner", () => {
    expect(readBuildHash(`/*!${COMMIT}*/rest`)).toBe("6e076");
  });

  it("fails when the bundle has no banner", () => {
    expect(() => readBuildHash("!function(){}()")).toThrow(/banner/);
  });
});

describe("toRegistryTokenName", () => {
  it("shortens bg-surface and bg-fill names the way the registry always has", () => {
    expect(toRegistryTokenName("bg-surface-secondary")).toBe("surface-secondary");
    expect(toRegistryTokenName("bg-fill-brand-hover")).toBe("fill-brand-hover");
    expect(toRegistryTokenName("bg-surface")).toBe("surface");
  });

  it("leaves other names alone", () => {
    expect(toRegistryTokenName("bg")).toBe("bg");
    expect(toRegistryTokenName("text-link")).toBe("text-link");
    expect(toRegistryTokenName("bg-surfaceish")).toBe("bg-surfaceish");
  });
});

describe("extractColorTokens", () => {
  const { declarations, references } = declareManyColors(60);

  it("lets the admin-next theme override the base theme", () => {
    const bundle = buildBundle({
      base: `${declarations};--p-color-text-6e076:#303030;--p-color-bg-surface-6e076:#fff`,
      adminNext: "--p-color-text-6e076:#101010",
      usage: `${references};color:var(--p-color-text-6e076);color:var(--p-color-bg-surface-6e076)`,
    });

    const { tokens } = extractColorTokens(bundle);

    expect(tokens.get("text")).toBe("#101010");
    expect(tokens.get("surface")).toBe("#fff");
  });

  it("uses the fallback of a high-contrast token and rewrites aliases to registry names", () => {
    const bundle = buildBundle({
      base: declarations,
      adminNext:
        "--p-color-border-focus-6e076:var(--s-token-color-border-focus-when-prefers-contrast-6e076,rgba(80,131,240,1));--p-color-input-border-active-6e076:var(--p-color-bg-surface-hover-6e076);--p-color-bg-surface-hover-6e076:#f7f7f7",
      usage: `${references};color:var(--p-color-border-focus-6e076);color:var(--p-color-input-border-active-6e076)`,
    });

    const { tokens } = extractColorTokens(bundle);

    expect(tokens.get("border-focus")).toBe("rgba(80, 131, 240, 1)");
    expect(tokens.get("input-border-active")).toBe("var(--es-surface-hover)");
  });

  it("leaves out colors no component references", () => {
    const bundle = buildBundle({
      base: `${declarations};--p-color-never-used-6e076:#123456`,
      adminNext: "",
      usage: references,
    });

    const { tokens } = extractColorTokens(bundle);

    expect(tokens.has("never-used")).toBe(false);
  });

  it("fails when too few tokens come out, so a changed bundle format is noticed", () => {
    const bundle = buildBundle({
      base: "--p-color-text-6e076:#303030",
      adminNext: "",
      usage: "color:var(--p-color-text-6e076)",
    });

    expect(() => extractColorTokens(bundle)).toThrow(/Only 1 tokens extracted/);
  });

  it("fails when a theme block is missing", () => {
    expect(() => extractColorTokens(`/*!${COMMIT}*/!function(){}()`)).toThrow(/base theme block/);
  });

  it("fails when a value still points at a hashed variable it could not resolve", () => {
    const bundle = buildBundle({
      base: `${declarations};--p-color-text-6e076:var(--p-spacing-6e076)`,
      adminNext: "",
      usage: `${references};color:var(--p-color-text-6e076)`,
    });

    expect(() => extractColorTokens(bundle)).toThrow(/still references a hashed variable/);
  });
});
