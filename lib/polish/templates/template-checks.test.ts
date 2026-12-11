import { describe, expect, it } from "vitest";

import { checkDesign } from "../check-design/check-design";
import { findCopyProblems } from "../copy-check/find-copy-problems";
import { type CopyString } from "../copy-check/types";
import { readBuiltBannedWordsJson } from "../built-registry";
import { readTemplateCode } from "../get-template";
import { parseBannedWords } from "../rules/banned-words";
import { type TemplateEntry } from "./catalogue";
import { extractTemplateCopy } from "./extract-template-copy";
import { REGISTERED_TEMPLATES } from "./registered-templates";
import { readRuleSummaries } from "./rule-summaries";

const BANNED_WORDS = parseBannedWords(readBuiltBannedWordsJson());

type Flag = { ruleId: string; where: string };

function readTemplateFiles(entry: TemplateEntry) {
  const code = readTemplateCode(entry);
  return [...code.files, ...code.optionalParts.flatMap((part) => part.files)];
}

// The sample copy repeats strings the code shows. Counting them twice would break "one Learn more link per screen".
function removeRepeats(strings: CopyString[]): CopyString[] {
  const seen = new Set<string>();
  return strings.filter((string) => {
    const key = `${string.role}|${string.text}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function findCopyFlags(entry: TemplateEntry): Flag[] {
  const codeStrings = extractTemplateCopy(readTemplateFiles(entry));
  const sampleStrings: CopyString[] = entry.sampleCopy.map((copy) => ({ text: copy.text, role: copy.role }));
  const reports = findCopyProblems({ strings: removeRepeats([...codeStrings, ...sampleStrings]), bannedWords: BANNED_WORDS });
  return reports.flatMap((report) =>
    report.problems.map((problem) => ({ ruleId: problem.ruleId, where: `${report.role ?? "text"} ${JSON.stringify(report.text)}` })),
  );
}

function findDesignFlags(entry: TemplateEntry): Flag[] {
  return readTemplateFiles(entry).flatMap((file) =>
    checkDesign({ code: file.content, language: "tsx" }).map((flag) => ({
      ruleId: flag.ruleId,
      where: `${file.target} line ${flag.line}: ${flag.found}`,
    })),
  );
}

function describeFlags(flags: Flag[]): string[] {
  return flags.map((flag) => `${flag.ruleId} at ${flag.where}`);
}

// POS templates are checked with the POS checks, in pos-template-checks.test.ts.
describe.each(REGISTERED_TEMPLATES.filter((entry) => entry.surface === "admin").map((entry) => [entry.name, entry] as const))("template %s", (_name, entry) => {
  const keptRuleIds = new Set(entry.keptExceptions.map((exception) => exception.ruleId));
  const flags = [...findCopyFlags(entry), ...findDesignFlags(entry)];

  it("shows copy that the copy check can read", () => {
    expect(extractTemplateCopy(readTemplateFiles(entry)).length).toBeGreaterThan(5);
  });

  it("breaks no copy or design rule without a kept exception that gives a reason", () => {
    const unexcused = flags.filter((flag) => !keptRuleIds.has(flag.ruleId));

    expect(describeFlags(unexcused)).toEqual([]);
  });

  it("keeps no exception for a lint rule that nothing breaks any more", () => {
    const lintRuleIds = new Set(
      readRuleSummaries([...keptRuleIds])
        .filter((rule) => rule.check === "lint")
        .map((rule) => rule.id),
    );
    const flaggedRuleIds = new Set(flags.map((flag) => flag.ruleId));

    expect([...lintRuleIds].filter((ruleId) => !flaggedRuleIds.has(ruleId))).toEqual([]);
  });
});
