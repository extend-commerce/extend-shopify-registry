import { describe, expect, it } from "vitest";

import {
  compareScreenshots,
  describeRateLimitReset,
  findManifestMismatches,
  formatReport,
  isRateLimitResponse,
  readScreenshotDirectory,
  toScreenshotEntries,
} from "./check-pos-look-core.mjs";

const DIRECTORY = "packages/screenshots/";

function entry(name, sha) {
  return { path: `${DIRECTORY}${name}`, sha };
}

describe("compareScreenshots", () => {
  const manifestScreenshots = [entry("badge.png", "a1"), entry("button.png", "b1")];
  const pinnedEntries = [entry("badge.png", "a1"), entry("button.png", "b1"), entry("old-extra.png", "c1")];

  it("finds nothing when every manifest screenshot is the same and none is new", () => {
    expect(compareScreenshots({ manifestScreenshots, pinnedEntries, currentEntries: pinnedEntries })).toEqual({ changed: [], removed: [], added: [] });
  });

  it("reports a manifest screenshot with another SHA as changed, with both SHAs", () => {
    const currentEntries = [entry("badge.png", "a2"), entry("button.png", "b1"), entry("old-extra.png", "c1")];

    expect(compareScreenshots({ manifestScreenshots, pinnedEntries, currentEntries }).changed).toEqual([{ path: `${DIRECTORY}badge.png`, pinnedSha: "a1", currentSha: "a2" }]);
  });

  it("reports a manifest screenshot that is gone as removed", () => {
    const currentEntries = [entry("button.png", "b1"), entry("old-extra.png", "c1")];

    expect(compareScreenshots({ manifestScreenshots, pinnedEntries, currentEntries }).removed).toEqual([`${DIRECTORY}badge.png`]);
  });

  it("reports a screenshot that was not in the pinned folder as added, in sorted order", () => {
    const currentEntries = [...pinnedEntries, entry("z-new.png", "d1"), entry("a-new.png", "e1")];

    expect(compareScreenshots({ manifestScreenshots, pinnedEntries, currentEntries }).added).toEqual([`${DIRECTORY}a-new.png`, `${DIRECTORY}z-new.png`]);
  });

  it("does not report a screenshot outside the manifest that was already there, even when it changed", () => {
    const currentEntries = [entry("badge.png", "a1"), entry("button.png", "b1"), entry("old-extra.png", "c2")];

    expect(compareScreenshots({ manifestScreenshots, pinnedEntries, currentEntries })).toEqual({ changed: [], removed: [], added: [] });
  });
});

describe("findManifestMismatches", () => {
  it("finds a manifest SHA that is not the one at the pinned commit, and a path the pinned commit does not have", () => {
    const manifestScreenshots = [entry("badge.png", "a1"), entry("button.png", "wrong"), entry("ghost.png", "g1")];
    const pinnedEntries = [entry("badge.png", "a1"), entry("button.png", "b1")];

    expect(findManifestMismatches({ manifestScreenshots, pinnedEntries })).toEqual([
      `${DIRECTORY}button.png has SHA wrong in the manifest but b1 in the pinned commit.`,
      `${DIRECTORY}ghost.png is in the manifest but not in the pinned commit.`,
    ]);
  });

  it("finds nothing when the manifest agrees with the pinned commit", () => {
    const entries = [entry("badge.png", "a1")];

    expect(findManifestMismatches({ manifestScreenshots: entries, pinnedEntries: entries })).toEqual([]);
  });
});

describe("readScreenshotDirectory", () => {
  it("returns the one folder the manifest screenshots share", () => {
    expect(readScreenshotDirectory([entry("a.png", "1"), entry("b.png", "2")])).toBe(DIRECTORY);
  });

  it("refuses an empty manifest and a manifest that spans folders", () => {
    expect(() => readScreenshotDirectory([])).toThrow(/exactly one folder/);
    expect(() => readScreenshotDirectory([entry("a.png", "1"), { path: "other/b.png", sha: "2" }])).toThrow(/exactly one folder/);
  });
});

describe("toScreenshotEntries", () => {
  it("gives paths from the repo root and leaves out sub folders", () => {
    const treeEntries = [
      { path: "badge.png", type: "blob", sha: "a1" },
      { path: "nested", type: "tree", sha: "t1" },
    ];

    expect(toScreenshotEntries(DIRECTORY, treeEntries)).toEqual([entry("badge.png", "a1")]);
  });
});

describe("formatReport", () => {
  const base = {
    repository: "Shopify/ui-extensions",
    branch: "2026-10",
    pinnedCommit: "9e33121efd2954b6c91a21ec444fd372ff0bbd59",
    currentCommit: "1234567890abcdef1234567890abcdef12345678",
    manifestCount: 27,
    mismatches: [],
  };

  it("says there are no changes only when nothing changed, was removed or added", () => {
    const { lines, hasFindings } = formatReport({ ...base, comparison: { changed: [], removed: [], added: [] } });

    expect(hasFindings).toBe(false);
    expect(lines.at(-1)).toMatch(/^No changes\. All 27 manifest screenshots/);
  });

  it("lists changed, removed and added screenshots and never says there are no changes", () => {
    const comparison = {
      changed: [{ path: `${DIRECTORY}badge.png`, pinnedSha: "6bcc5c674856", currentSha: "abcdef012345" }],
      removed: [`${DIRECTORY}banner.png`],
      added: [`${DIRECTORY}new.png`],
    };

    const { lines, hasFindings } = formatReport({ ...base, comparison });
    const text = lines.join("\n");

    expect(hasFindings).toBe(true);
    expect(text).toContain("Changed screenshots (1)");
    expect(text).toContain(`${DIRECTORY}badge.png (6bcc5c6 to abcdef0)`);
    expect(text).toContain("Removed screenshots (1)");
    expect(text).toContain("Added screenshots (1)");
    expect(text).not.toContain("No changes");
  });

  it("counts a manifest problem as a finding", () => {
    const { hasFindings, lines } = formatReport({ ...base, comparison: { changed: [], removed: [], added: [] }, mismatches: ["x is wrong."] });

    expect(hasFindings).toBe(true);
    expect(lines.join("\n")).toContain("Manifest problems (1)");
  });
});

describe("isRateLimitResponse", () => {
  const response = { status: 403, rateLimitRemaining: null, retryAfter: null, message: "Forbidden" };

  it("recognises an exhausted limit, a retry-after header and the rate limit message", () => {
    expect(isRateLimitResponse({ ...response, rateLimitRemaining: "0" })).toBe(true);
    expect(isRateLimitResponse({ ...response, status: 429, retryAfter: "60" })).toBe(true);
    expect(isRateLimitResponse({ ...response, message: "API rate limit exceeded for 1.2.3.4" })).toBe(true);
  });

  it("does not treat an ordinary 403 or any other status as a rate limit", () => {
    expect(isRateLimitResponse(response)).toBe(false);
    expect(isRateLimitResponse({ ...response, status: 500, rateLimitRemaining: "0" })).toBe(false);
  });
});

describe("describeRateLimitReset", () => {
  it("turns epoch seconds into a UTC time", () => {
    expect(describeRateLimitReset("1797245916")).toBe("2026-12-14T10:58:36Z");
  });

  it("says later when the header is missing or not a number", () => {
    expect(describeRateLimitReset(null)).toBe("later");
    expect(describeRateLimitReset("soon")).toBe("later");
  });
});
