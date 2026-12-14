import { describe, expect, it } from "vitest";

import { readPosTags } from "@/scripts/read-pos-types.mjs";

import { listGuessedTokens, POS_LOOK_TOKENS, resolveLookTokens } from "../_pos/look/pos-look-tokens";
import {
  describeTokenRole,
  findCoverageGaps,
  groupBy,
  isRoleNamed,
  listGuessedRows,
  listTagComparisons,
  listTokenRows,
  PINNED_COMMIT_SHORT,
  SHOPIFY_RAW_BASE_URL,
  TAG_SAMPLES,
  toComparisonView,
  toExampleUrl,
  toRepositoryFileUrl,
  toSampleId,
  toScreenshotUrl,
} from "./calibration-model";
import type { TagSample } from "./tag-sample";

const SHOPIFY_TAG = /<(s-[a-z-]+)/g;

function listTagsUsedIn(html: string): string[] {
  return [...new Set([...html.matchAll(SHOPIFY_TAG)].map((match) => match[1] ?? ""))];
}

describe("the tag comparisons", () => {
  it("cover every POS tag in Shopify's package exactly once", () => {
    expect(findCoverageGaps(readPosTags())).toEqual({ missing: [], repeated: [], unknown: [] });
  });

  it("say which tags have no screenshot from Shopify", () => {
    const withoutScreenshot = listTagComparisons()
      .filter((comparison) => !comparison.hasScreenshot)
      .map((comparison) => comparison.tag);

    expect(withoutScreenshot).toEqual(["s-pos-list", "s-qr-code"]);
  });

  it("report a tag that no sample draws and a tag the package does not have", () => {
    const samples: TagSample[] = [{ name: "s-box", tags: ["s-box", "s-ghost"], html: "<s-box></s-box>" }];

    expect(findCoverageGaps(["s-box", "s-text"], samples)).toEqual({ missing: ["s-text"], repeated: [], unknown: ["s-ghost"] });
  });

  it("draw only tags that exist in Shopify's package", () => {
    const packageTags = readPosTags();
    const unknown = TAG_SAMPLES.flatMap((sample) => listTagsUsedIn(sample.html).filter((tag) => !packageTags.includes(tag)).map((tag) => `${sample.name}: ${tag}`));

    expect(unknown).toEqual([]);
  });

  it("draw each tag they claim to cover", () => {
    const missing = TAG_SAMPLES.flatMap((sample) => sample.tags.filter((tag) => !listTagsUsedIn(sample.html).includes(tag)).map((tag) => `${sample.name}: ${tag}`));

    expect(missing).toEqual([]);
  });

  it("give every comparison its own anchor", () => {
    const ids = TAG_SAMPLES.map((sample) => toSampleId(sample.name));

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("name an element the page can open for every sample that opens one", () => {
    const opened = TAG_SAMPLES.filter((sample) => sample.opens);
    const unfindable = opened.filter((sample) => {
      const selector = sample.opens ?? "";
      return selector.startsWith("#") ? !sample.html.includes(`id="${selector.slice(1)}"`) : !sample.html.includes(`<${selector}`);
    });

    expect(opened.length).toBeGreaterThan(0);
    expect(unfindable.map((sample) => sample.name)).toEqual([]);
  });

  it("keep markup that is only an extra state out of the list of covered tags", () => {
    const extras = TAG_SAMPLES.filter((sample) => sample.tags.length === 0);

    expect(extras.length).toBeGreaterThan(0);
    expect(extras.every((sample) => sample.screenshot === undefined && sample.example === undefined)).toBe(true);
  });
});

describe("the links to Shopify's repo", () => {
  it("load a screenshot by URL from raw.githubusercontent.com at the pinned commit", () => {
    expect(toScreenshotUrl("badge-default.png")).toMatch(
      /^https:\/\/raw\.githubusercontent\.com\/Shopify\/ui-extensions\/[0-9a-f]{40}\/packages\/ui-extensions\/docs\/surfaces\/point-of-sale\/screenshots\/badge-default\.png$/,
    );
    expect(SHOPIFY_RAW_BASE_URL).toContain(PINNED_COMMIT_SHORT);
  });

  it("link a docs example and a measured source on github.com at the same commit", () => {
    expect(toExampleUrl("Badge/examples/default.html")).toBe(
      `https://github.com/Shopify/ui-extensions/blob/${SHOPIFY_RAW_BASE_URL.split("/")[5]}/packages/ui-extensions/src/surfaces/point-of-sale/components/Badge/examples/default.html`,
    );
    expect(toRepositoryFileUrl("a/b.png")).toMatch(/^https:\/\/github\.com\/Shopify\/ui-extensions\/blob\/[0-9a-f]{40}\/a\/b\.png$/);
  });

  it("give a comparison its links, and none for what Shopify does not have", () => {
    const box = TAG_SAMPLES.find((sample) => sample.name === "s-box");
    const list = TAG_SAMPLES.find((sample) => sample.name === "s-pos-list");

    expect(box && toComparisonView(box).screenshotUrl).toBe(toScreenshotUrl("box-default.png"));
    expect(list && toComparisonView(list)).toMatchObject({ screenshotUrl: null, exampleUrl: null });
  });

  it("use only screenshot and example names of the expected shape", () => {
    const badScreenshots = TAG_SAMPLES.filter((sample) => sample.screenshot && !/^[a-z-]+-default\.png$/.test(sample.screenshot));
    const badExamples = TAG_SAMPLES.filter((sample) => sample.example && !/^[A-Za-z]+\/examples\/[a-z-]+\.html$/.test(sample.example));

    expect([...badScreenshots, ...badExamples].map((sample) => sample.name)).toEqual([]);
  });
});

describe("the guessed tokens", () => {
  const rows = listGuessedRows();
  const rowNames = rows.map((row) => row.name);

  it("list every token that is guessed in light mode or in dark mode", () => {
    const guessed = new Set([...listGuessedTokens(resolveLookTokens("light")), ...listGuessedTokens(resolveLookTokens("dark"))].map((entry) => entry.name));

    expect(new Set(rowNames)).toEqual(guessed);
    expect(rowNames.length).toBe(guessed.size);
  });

  it("do not list a token that is measured in both modes", () => {
    const measuredLight = Object.entries(POS_LOOK_TOKENS).filter(([name, token]) => token.basis === "measured" && !rowNames.includes(name));

    expect(measuredLight.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.entries.length > 0)).toBe(true);
  });

  it("show a dark-only guess under dark and a shared guess under both modes", () => {
    const darkOnly = rows.find((row) => row.name === "color.field-fill");
    const shared = rows.find((row) => row.name === "device.ipad-width");

    expect(darkOnly?.entries.map((entry) => entry.modes)).toEqual(["dark"]);
    expect(shared?.entries).toMatchObject([{ modes: "light and dark", value: "1080px" }]);
  });

  it("say what each one controls", () => {
    expect(rows.filter((row) => !isRoleNamed(row.name)).map((row) => row.name)).toEqual([]);
    expect(describeTokenRole("space.large-100")).toMatch(/spacing keyword/i);
    expect(describeTokenRole("color.critical-fill")).toBe("The fill of the critical tone, on badges and banners.");
  });
});

describe("the token rows", () => {
  it("hold every light token once, with a link to the image of each measured one", () => {
    const rows = listTokenRows();

    expect(rows.map((row) => row.name)).toEqual(Object.keys(POS_LOOK_TOKENS));
    const text = rows.find((row) => row.name === "color.text");
    expect(text?.light.sourceUrl).toBe(toRepositoryFileUrl("packages/ui-extensions/docs/surfaces/point-of-sale/screenshots/section-default.png"));
    expect(text?.dark?.value).toBe("#ffffff");
  });

  it("leave the dark value out when dark mode does not change the token", () => {
    const radius = listTokenRows().find((row) => row.name === "radius.card");

    expect(radius?.dark).toBeNull();
  });

  it("give a guessed token no link, since no image backs it", () => {
    expect(listTokenRows().find((row) => row.name === "space.large")?.light).toMatchObject({ basis: "guessed", sourceUrl: null });
  });
});

describe("groupBy", () => {
  it("keeps the order in which groups first appear", () => {
    expect(groupBy(["a1", "b1", "a2"], (item) => item[0] ?? "")).toEqual([
      { group: "a", items: ["a1", "a2"] },
      { group: "b", items: ["b1"] },
    ]);
  });
});
