import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";
import ts from "typescript";
import { describe, expect, it } from "vitest";

import { readBuiltBannedWordsJson } from "../built-registry";
import { checkPosDesign } from "../check-pos/check-pos-design";
import { findPosTarget, isTagAllowed } from "../check-pos/pos-targets";
import { scanJsxTags } from "../check-pos/scan-jsx-tags";
import { findCopyProblems } from "../copy-check/find-copy-problems";
import { type CopyString } from "../copy-check/types";
import { readTemplateCode } from "../get-template";
import { parseBannedWords } from "../rules/banned-words";
import { readPosDetails, type TemplateEntry } from "./catalogue";
import { readLocaleValues } from "./read-locale-values";
import { REGISTERED_TEMPLATES } from "./registered-templates";
import { readRuleSummaries } from "./rule-summaries";

type PosTemplate = Extract<TemplateEntry, { surface: "pos" }>;

const BANNED_WORDS = parseBannedWords(readBuiltBannedWordsJson());
const POS_TEMPLATES: PosTemplate[] = REGISTERED_TEMPLATES.filter((entry) => entry.surface === "pos");
const TEMPLATE_SOURCE_ROOT = fileURLToPath(new URL("../../../registry/extend-shopify/pos/", import.meta.url));
const REGISTRY_TARGET_PREFIX = `~/extensions/`;
const BUNDLE_LIMIT_BYTES = 64 * 1024;

type Flag = { ruleId: string; where: string };

function readSourceFolder(entry: PosTemplate): string {
  return path.join(TEMPLATE_SOURCE_ROOT, entry.name);
}

/** The path of a built file inside its template's source folder: `~/extensions/<name>/src/Tile.tsx` becomes `src/Tile.tsx`. */
function toSourcePath(entry: PosTemplate, registryTarget: string): string {
  return registryTarget.slice(`${REGISTRY_TARGET_PREFIX}${entry.name}/`.length);
}

function readBuiltFile(entry: PosTemplate, registryTarget: string): string {
  const file = readTemplateCode(entry).files.find((candidate) => candidate.target === registryTarget);
  if (!file) throw new Error(`The built item ${entry.codeSource} has no file ${registryTarget}`);
  return file.content;
}

function readLocaleStrings(entry: PosTemplate): CopyString[] {
  const roleByText = new Map(entry.sampleCopy.map((copy) => [copy.text, copy.role]));
  const values = readLocaleValues(readBuiltFile(entry, readPosDetails(entry).localeFile));
  return values.map((text) => ({ text, role: roleByText.get(text) }));
}

function findCopyFlags(entry: PosTemplate): Flag[] {
  const sampleStrings: CopyString[] = entry.sampleCopy.map((copy) => ({ text: copy.text, role: copy.role }));
  const reports = findCopyProblems({ strings: [...readLocaleStrings(entry), ...sampleStrings], bannedWords: BANNED_WORDS, surface: "pos" });
  return reports.flatMap((report) =>
    report.problems.map((problem) => ({ ruleId: problem.ruleId, where: `${report.role ?? "text"} ${JSON.stringify(report.text)}` })),
  );
}

function findDesignFlags(entry: PosTemplate): Flag[] {
  return readPosDetails(entry).targets.flatMap(({ target, file }) =>
    checkPosDesign({ code: readBuiltFile(entry, file), target, language: "tsx" }).flags.map((flag) => ({
      ruleId: flag.ruleId,
      where: `${file} line ${flag.line}: ${flag.found}`,
    })),
  );
}

function describeFlags(flags: Flag[]): string[] {
  return flags.map((flag) => `${flag.ruleId} at ${flag.where}`);
}

function typeCheckTemplate(entry: PosTemplate): string[] {
  const configPath = path.join(readSourceFolder(entry), "tsconfig.json");
  const config = ts.getParsedCommandLineOfConfigFile(configPath, undefined, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: (diagnostic) => { throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")); } });
  if (!config) throw new Error(`Cannot read ${configPath}`);
  const program = ts.createProgram({ rootNames: config.fileNames, options: config.options });
  return ts
    .getPreEmitDiagnostics(program)
    .map((diagnostic) => `${diagnostic.file?.fileName ?? "config"}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")}`);
}

/** The bundle a device would load: minified, Preact included, and no preview shim. */
async function measureBundleBytes(entry: PosTemplate, registryTarget: string): Promise<number> {
  const result = await build({
    entryPoints: [path.join(readSourceFolder(entry), toSourcePath(entry, registryTarget))],
    bundle: true,
    minify: true,
    write: false,
    format: "esm",
    platform: "browser",
    target: "es2022",
    jsx: "automatic",
    jsxImportSource: "preact",
    define: { "process.env.NODE_ENV": '"production"' },
    logLevel: "silent",
  });
  return result.outputFiles[0].contents.length;
}

// One TypeScript program per template takes about 3 seconds on a quiet machine and several times that when a build or another suite shares it.
const TYPE_CHECK_TIMEOUT_MS = 30_000;

describe("there are POS templates to check", () => {
  it("has at least one", () => {
    expect(POS_TEMPLATES.length).toBeGreaterThan(0);
  });
});

describe.each(POS_TEMPLATES.map((entry) => [entry.name, entry] as const))("POS template %s", (_name, entry) => {
  const details = readPosDetails(entry);
  const keptRuleIds = new Set(entry.keptExceptions.map((exception) => exception.ruleId));
  const flags = [...findCopyFlags(entry), ...findDesignFlags(entry)];

  it("ships the code of its source folder", () => {
    for (const { file } of details.targets) {
      const source = readFileSync(path.join(readSourceFolder(entry), toSourcePath(entry, file)), "utf8");

      expect(readBuiltFile(entry, file)).toBe(source);
    }
    const locale = readFileSync(path.join(readSourceFolder(entry), toSourcePath(entry, details.localeFile)), "utf8");
    expect(readBuiltFile(entry, details.localeFile)).toBe(locale);
  });

  it("repeats every locale value in its sample copy, and nothing else", () => {
    const localeTexts = new Set(readLocaleStrings(entry).map((string) => string.text));
    const sampleTexts = new Set(entry.sampleCopy.map((copy) => copy.text));

    expect([...localeTexts].filter((text) => !sampleTexts.has(text))).toEqual([]);
    expect([...sampleTexts].filter((text) => !localeTexts.has(text))).toEqual([]);
  });

  it("breaks no copy or design rule without a kept exception that gives a reason", () => {
    const unexcused = flags.filter((flag) => !keptRuleIds.has(flag.ruleId));

    expect(describeFlags(unexcused)).toEqual([]);
  });

  it("keeps no exception for a lint rule that nothing breaks any more", () => {
    const lintRuleIds = readRuleSummaries([...keptRuleIds])
      .filter((rule) => rule.check === "lint")
      .map((rule) => rule.id);
    const flaggedRuleIds = new Set(flags.map((flag) => flag.ruleId));

    expect(lintRuleIds.filter((ruleId) => !flaggedRuleIds.has(ruleId))).toEqual([]);
  });

  it("renders only the components its target allows", () => {
    const disallowed = details.targets.flatMap(({ target, file }) => {
      const kind = findPosTarget(target)?.kind;
      if (!kind) throw new Error(`${target} is not a target Polish knows`);
      return scanJsxTags(readBuiltFile(entry, file))
        .filter((tag) => tag.name.startsWith("s-") && !isTagAllowed(kind, tag.name))
        .map((tag) => `${tag.name} in ${file}`);
    });

    expect(disallowed).toEqual([]);
  });

  it("type-checks against @shopify/ui-extensions for each target", () => {
    expect(typeCheckTemplate(entry)).toEqual([]);
  }, TYPE_CHECK_TIMEOUT_MS);

  it.each(details.targets.map(({ target, file }) => [target, file] as const))(
    "builds a bundle of 64 KB or smaller for %s (POS-TGT-09)",
    async (_target, file) => {
      expect(await measureBundleBytes(entry, file)).toBeLessThanOrEqual(BUNDLE_LIMIT_BYTES);
    },
  );
});
