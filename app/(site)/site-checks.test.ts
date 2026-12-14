import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { checkDesign } from "@/lib/polish/check-design/check-design";
import { findCopyProblems } from "@/lib/polish/copy-check/find-copy-problems";
import { readBuiltBannedWordsJson } from "@/lib/polish/built-registry";
import { parseBannedWords } from "@/lib/polish/rules/banned-words";
import { extractTemplateCopy } from "@/lib/polish/templates/extract-template-copy";

const BANNED_WORDS = parseBannedWords(readBuiltBannedWordsJson());

const SITE_FILES_WITH_COPY = [
  "app/(site)/page.tsx",
  "app/(site)/setup/page.tsx",
  "components/site-header.tsx",
  "components/site-nav-items.ts",
  "components/site-footer.tsx",
  "app/gallery/pos-look/page.tsx",
  "app/gallery/pos-look/token-sections.tsx",
  "app/gallery/pos-look/tag-comparisons.tsx",
  "app/gallery/pos-look/shopify-screenshot.tsx",
];

const SITE_FILES_WITH_STYLES = [
  ...SITE_FILES_WITH_COPY,
  "app/(site)/layout.tsx",
  "app/(site)/components/page.tsx",
  "app/(site)/compare/page.tsx",
  "app/gallery/(chrome)/layout.tsx",
  "components/code-block.tsx",
  "components/origin-code-block.tsx",
];

function readSiteFile(path: string): { target: string; content: string } {
  const absolutePath = fileURLToPath(new URL(`../../${path}`, import.meta.url));
  return { target: path, content: readFileSync(absolutePath, "utf8") };
}

describe("the site's copy", () => {
  it("breaks no copy rule on the home page, the setup page, the header or the footer", () => {
    const strings = extractTemplateCopy(SITE_FILES_WITH_COPY.map(readSiteFile));

    const reports = findCopyProblems({ strings, bannedWords: BANNED_WORDS }).filter((report) => report.problems.length > 0);

    expect(reports.map((report) => `${report.role} ${JSON.stringify(report.text)}: ${report.problems.map((problem) => `${problem.ruleId} ${problem.message}`)}`)).toEqual([]);
    expect(strings.length).toBeGreaterThan(15);
  });
});

describe("the site's design", () => {
  it.each(SITE_FILES_WITH_STYLES)("breaks no design rule in %s", (path) => {
    const flags = checkDesign({ code: readSiteFile(path).content, language: "tsx" });

    expect(flags.map((flag) => `${flag.ruleId} line ${flag.line}: ${flag.found}`)).toEqual([]);
  });
});
