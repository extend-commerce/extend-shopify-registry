import { describe, expect, it } from "vitest";

import { parseChecklists, renderChecklistsMarkdown } from "./checklists";

const CHECKLISTS_FILE = `# Checklists

Answer yes or no. Yes means pass.

## Copy checklist

1. Does each heading say what it is for?
2. Is every sentence needed?

## Design checklist

1. Does every animation have a purpose?
`;

describe("parseChecklists", () => {
  it("returns the copy and design questions in order, without their numbers", () => {
    const checklists = parseChecklists(CHECKLISTS_FILE);

    expect(checklists.copy).toEqual([
      "Does each heading say what it is for?",
      "Is every sentence needed?",
    ]);
    expect(checklists.design).toEqual(["Does every animation have a purpose?"]);
  });

  it("fails when a section is missing, so a half checklist never ships", () => {
    const withoutDesign = CHECKLISTS_FILE.replace("## Design checklist", "## Other");

    expect(() => parseChecklists(withoutDesign)).toThrow(/Design checklist/);
  });

  it("writes back exactly the markdown that was parsed", () => {
    expect(renderChecklistsMarkdown(parseChecklists(CHECKLISTS_FILE))).toBe(CHECKLISTS_FILE);
  });
});
