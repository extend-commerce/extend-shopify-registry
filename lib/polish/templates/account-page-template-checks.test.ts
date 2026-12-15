import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants as zlibConstants } from "node:zlib";

import { build } from "esbuild";
import ts from "typescript";
import { describe, expect, it } from "vitest";

import { readBuiltBannedWordsJson } from "../built-registry";
import { checkExtensionDesign } from "../check-extension/check-extension-design";
import { findExtensionTarget } from "../check-extension/extension-targets";
import { findCopyProblems } from "../copy-check/find-copy-problems";
import { type CopyString } from "../copy-check/types";
import { readTemplateCode } from "../get-template";
import { parseBannedWords } from "../rules/banned-words";
import { readExtensionDetails, type TemplateEntry } from "./catalogue";
import { readLocaleValues } from "./read-locale-values";
import { REGISTERED_TEMPLATES } from "./registered-templates";
import { readRuleSummaries } from "./rule-summaries";

type AccountTemplate = Extract<TemplateEntry, { surface: "customer-account" }>;

const ACCOUNT_PAGE_TEMPLATE_NAMES = ["account-list-page", "account-order-form-page"];
const BANNED_WORDS = parseBannedWords(readBuiltBannedWordsJson());
const ACCOUNT_TEMPLATES: AccountTemplate[] = REGISTERED_TEMPLATES.filter(
  (entry): entry is AccountTemplate => entry.surface === "customer-account" && ACCOUNT_PAGE_TEMPLATE_NAMES.includes(entry.name),
);
const TEMPLATE_SOURCE_ROOT = fileURLToPath(new URL("../../../registry/extend-shopify/customer-account/", import.meta.url));
const REGISTRY_TARGET_PREFIX = "~/extensions/";
// EXT-PRF-01: a full-page customer account extension may be 128 KB after Brotli at quality 11.
const FULL_PAGE_BUNDLE_LIMIT_BYTES = 128 * 1024;
const BROTLI_QUALITY = 11;

type Flag = { ruleId: string; where: string };

function readSourceFolder(entry: AccountTemplate): string {
  return path.join(TEMPLATE_SOURCE_ROOT, entry.name);
}

/** The path of a built file inside its template's source folder: `~/extensions/<name>/src/Page.tsx` becomes `src/Page.tsx`. */
function toSourcePath(entry: AccountTemplate, registryTarget: string): string {
  return registryTarget.slice(`${REGISTRY_TARGET_PREFIX}${entry.name}/`.length);
}

function readBuiltFile(entry: AccountTemplate, registryTarget: string): string {
  const file = readTemplateCode(entry).files.find((candidate) => candidate.target === registryTarget);
  if (!file) throw new Error(`The built item ${entry.codeSource} has no file ${registryTarget}`);
  return file.content;
}

function readLocaleStrings(entry: AccountTemplate): CopyString[] {
  const roleByText = new Map(entry.sampleCopy.map((copy) => [copy.text, copy.role]));
  const values = readLocaleValues(readBuiltFile(entry, readExtensionDetails(entry).localeFile));
  return values.map((text) => ({ text, role: roleByText.get(text) }));
}

function findCopyFlags(entry: AccountTemplate): Flag[] {
  const sampleStrings: CopyString[] = entry.sampleCopy.map((copy) => ({ text: copy.text, role: copy.role }));
  const reports = findCopyProblems({ strings: [...readLocaleStrings(entry), ...sampleStrings], bannedWords: BANNED_WORDS, surface: "customer-account" });
  return reports.flatMap((report) => report.problems.map((problem) => ({ ruleId: problem.ruleId, where: `${report.role ?? "text"} ${JSON.stringify(report.text)}` })));
}

function findDesignFlags(entry: AccountTemplate): Flag[] {
  return readExtensionDetails(entry).targets.flatMap(({ target, file }) =>
    checkExtensionDesign({ code: readBuiltFile(entry, file), target, surface: "customer-account", language: "tsx" }).flags.map((flag) => ({
      ruleId: flag.ruleId,
      where: `${file} line ${flag.line}: ${flag.found}`,
    })),
  );
}

function describeFlags(flags: Flag[]): string[] {
  return flags.map((flag) => `${flag.ruleId} at ${flag.where}`);
}

function typeCheckTemplate(entry: AccountTemplate): string[] {
  const configPath = path.join(readSourceFolder(entry), "tsconfig.json");
  const config = ts.getParsedCommandLineOfConfigFile(configPath, undefined, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
      throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
    },
  });
  if (!config) throw new Error(`Cannot read ${configPath}`);
  const program = ts.createProgram({ rootNames: config.fileNames, options: config.options });
  return ts.getPreEmitDiagnostics(program).map((diagnostic) => `${diagnostic.file?.fileName ?? "config"}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")}`);
}

/** The bundle Shopify measures: minified, Preact included, no preview shim, then Brotli at quality 11. */
async function measureBundleBytes(entry: AccountTemplate, registryTarget: string): Promise<number> {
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
  const compressed = brotliCompressSync(result.outputFiles[0].contents, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: BROTLI_QUALITY } });
  return compressed.length;
}

// One TypeScript program per template takes about 3 seconds on a quiet machine and several times that when a build or another suite shares it.
const TYPE_CHECK_TIMEOUT_MS = 30_000;

describe("there are customer account page templates to check", () => {
  it("has both", () => {
    expect(ACCOUNT_TEMPLATES.map((entry) => entry.name)).toEqual(ACCOUNT_PAGE_TEMPLATE_NAMES);
  });
});

describe.each(ACCOUNT_TEMPLATES.map((entry) => [entry.name, entry] as const))("customer account template %s", (_name, entry) => {
  const details = readExtensionDetails(entry);
  const keptRuleIds = new Set(entry.keptExceptions.map((exception) => exception.ruleId));
  const flags = [...findCopyFlags(entry), ...findDesignFlags(entry)];

  it("ships the code of its source folder", () => {
    for (const { file } of details.targets) {
      expect(readBuiltFile(entry, file)).toBe(readFileSync(path.join(readSourceFolder(entry), toSourcePath(entry, file)), "utf8"));
    }
    expect(readBuiltFile(entry, details.localeFile)).toBe(readFileSync(path.join(readSourceFolder(entry), toSourcePath(entry, details.localeFile)), "utf8"));
  });

  it("is one full-page target on its own, because a full page cannot share an extension (EXT-TGT-12)", () => {
    expect(details.targets).toHaveLength(1);
    expect(findExtensionTarget(details.targets[0]?.target ?? "")).toMatchObject({ surface: "customer-account", kind: "full-page" });
  });

  it("puts its target in the config snippet", () => {
    for (const { target, file } of details.targets) {
      expect(details.configSnippet).toContain(`target = "${target}"`);
      expect(details.configSnippet).toContain(`module = "./src/${path.basename(file)}"`);
    }
  });

  it("turns on in the config snippet every capability it lists, and no other", () => {
    const snippetCapabilities = [...details.configSnippet.matchAll(/^(\w+_access|collect_buyer_consent) = true$/gm)].map((match) => match[1]);

    if (!("capabilities" in details)) throw new Error("A customer account template lists its capabilities.");
    expect(snippetCapabilities.sort()).toEqual(details.capabilities.map((item) => item.capability).sort());
  });

  it("repeats every locale value in its sample copy, and nothing else", () => {
    const localeTexts = new Set(readLocaleStrings(entry).map((string) => string.text));
    const sampleTexts = new Set(entry.sampleCopy.map((copy) => copy.text));

    expect([...localeTexts].filter((text) => !sampleTexts.has(text))).toEqual([]);
    expect([...sampleTexts].filter((text) => !localeTexts.has(text))).toEqual([]);
  });

  it("passes check_design for customer-account and its target with no flag, and check_copy on its copy", () => {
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

  it("type-checks against @shopify/ui-extensions for its target", () => {
    expect(typeCheckTemplate(entry)).toEqual([]);
  }, TYPE_CHECK_TIMEOUT_MS);

  it.each(details.targets.map(({ target, file }) => [target, file] as const))(
    "builds a bundle of 128 KB or smaller after Brotli quality 11 for %s (EXT-PRF-01)",
    async (_target, file) => {
      expect(await measureBundleBytes(entry, file)).toBeLessThanOrEqual(FULL_PAGE_BUNDLE_LIMIT_BYTES);
    },
  );
});
