import { readFileSync } from "node:fs";
import { brotliCompressSync, constants } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";
import ts from "typescript";
import { describe, expect, it } from "vitest";

import { readBuiltBannedWordsJson } from "../built-registry";
import { checkExtensionDesign } from "../check-extension/check-extension-design";
import { findExtensionTarget } from "../check-extension/extension-targets";
import { scanJsxTags } from "../check-jsx/scan-jsx-tags";
import { findCopyProblems } from "../copy-check/find-copy-problems";
import { type CopyString } from "../copy-check/types";
import { readTemplateCode } from "../get-template";
import { parseBannedWords } from "../rules/banned-words";
import { readExtensionDetails, type TemplateEntry } from "./catalogue";
import { readLocaleValues } from "./read-locale-values";
import { REGISTERED_TEMPLATES } from "./registered-templates";
import { readRuleSummaries } from "./rule-summaries";

type CheckoutTemplate = Extract<TemplateEntry, { surface: "checkout" }>;

const BANNED_WORDS = parseBannedWords(readBuiltBannedWordsJson());
const CHECKOUT_TEMPLATES: CheckoutTemplate[] = REGISTERED_TEMPLATES.filter((entry) => entry.surface === "checkout");
const TEMPLATE_SOURCE_ROOT = fileURLToPath(new URL("../../../registry/extend-shopify/checkout/", import.meta.url));
const REGISTRY_TARGET_PREFIX = "~/extensions/";
const BUNDLE_LIMIT_BYTES = 64 * 1024;
const REQUEST_TIMEOUT_LITERAL = "10_000";
// One TypeScript program per template takes about 3 seconds on a quiet machine and several times that when a build or another suite shares it.
const TYPE_CHECK_TIMEOUT_MS = 30_000;

type Flag = { ruleId: string; where: string };

function readSourceFolder(entry: CheckoutTemplate): string {
  return path.join(TEMPLATE_SOURCE_ROOT, entry.name);
}

/** The path of a built file inside its template's source folder: `~/extensions/<name>/src/Survey.tsx` becomes `src/Survey.tsx`. */
function toSourcePath(entry: CheckoutTemplate, registryTarget: string): string {
  return registryTarget.slice(`${REGISTRY_TARGET_PREFIX}${entry.name}/`.length);
}

function readBuiltFile(entry: CheckoutTemplate, registryTarget: string): string {
  const file = readTemplateCode(entry).files.find((candidate) => candidate.target === registryTarget);
  if (!file) throw new Error(`The built item ${entry.codeSource} has no file ${registryTarget}`);
  return file.content;
}

function readLocaleStrings(entry: CheckoutTemplate): CopyString[] {
  const roleByText = new Map(entry.sampleCopy.map((copy) => [copy.text, copy.role]));
  return readLocaleValues(readBuiltFile(entry, readExtensionDetails(entry).localeFile)).map((text) => ({ text, role: roleByText.get(text) }));
}

function findCopyFlags(entry: CheckoutTemplate): Flag[] {
  const sampleStrings: CopyString[] = entry.sampleCopy.map((copy) => ({ text: copy.text, role: copy.role }));
  const reports = findCopyProblems({ strings: [...readLocaleStrings(entry), ...sampleStrings], bannedWords: BANNED_WORDS, surface: "checkout" });
  return reports.flatMap((report) => report.problems.map((problem) => ({ ruleId: problem.ruleId, where: `${report.role ?? "text"} ${JSON.stringify(report.text)}` })));
}

function findDesignFlags(entry: CheckoutTemplate): Flag[] {
  return readExtensionDetails(entry).targets.flatMap(({ target, file }) => {
    const { flags, skippedNote } = checkExtensionDesign({ code: readBuiltFile(entry, file), target, surface: "checkout", language: "tsx" });
    const skipped = skippedNote === null ? [] : [{ ruleId: "skipped", where: skippedNote }];
    return [...flags.map((flag) => ({ ruleId: flag.ruleId, where: `${file} line ${flag.line}: ${flag.found}` })), ...skipped];
  });
}

function describeFlags(flags: Flag[]): string[] {
  return flags.map((flag) => `${flag.ruleId} at ${flag.where}`);
}

function typeCheckTemplate(entry: CheckoutTemplate): string[] {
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
async function measureBundleBytes(entry: CheckoutTemplate, registryTarget: string): Promise<number> {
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
  return brotliCompressSync(result.outputFiles[0].contents, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length;
}

describe("there are checkout templates to check", () => {
  it("has at least one", () => {
    expect(CHECKOUT_TEMPLATES.length).toBeGreaterThan(0);
  });
});

describe.each(CHECKOUT_TEMPLATES.map((entry) => [entry.name, entry] as const))("checkout template %s", (_name, entry) => {
  const details = readExtensionDetails(entry);
  const keptRuleIds = new Set(entry.keptExceptions.map((exception) => exception.ruleId));
  const flags = [...findCopyFlags(entry), ...findDesignFlags(entry)];
  const sources = details.targets.map(({ file }) => readBuiltFile(entry, file));

  it("ships the code of its source folder", () => {
    for (const { file } of details.targets) {
      expect(readBuiltFile(entry, file)).toBe(readFileSync(path.join(readSourceFolder(entry), toSourcePath(entry, file)), "utf8"));
    }
    expect(readBuiltFile(entry, details.localeFile)).toBe(readFileSync(path.join(readSourceFolder(entry), toSourcePath(entry, details.localeFile)), "utf8"));
  });

  it("repeats every locale value in its sample copy, and nothing else", () => {
    const localeTexts = new Set(readLocaleStrings(entry).map((string) => string.text));
    const sampleTexts = new Set(entry.sampleCopy.map((copy) => copy.text));

    expect([...localeTexts].filter((text) => !sampleTexts.has(text))).toEqual([]);
    expect([...sampleTexts].filter((text) => !localeTexts.has(text))).toEqual([]);
  });

  it("names only targets that Polish knows for checkout", () => {
    expect(details.targets.filter(({ target }) => findExtensionTarget(target)?.surface !== "checkout")).toEqual([]);
  });

  it("passes check_design for its own surface and target with no flag, and with no check skipped", () => {
    expect(describeFlags(findDesignFlags(entry))).toEqual([]);
  });

  it("breaks no copy or design rule without a kept exception that gives a reason", () => {
    expect(describeFlags(flags.filter((flag) => !keptRuleIds.has(flag.ruleId)))).toEqual([]);
  });

  it("keeps no exception for a lint rule that nothing breaks any more", () => {
    const lintRuleIds = readRuleSummaries([...keptRuleIds])
      .filter((rule) => rule.check === "lint")
      .map((rule) => rule.id);
    const flaggedRuleIds = new Set(flags.map((flag) => flag.ruleId));

    expect(lintRuleIds.filter((ruleId) => !flaggedRuleIds.has(ruleId))).toEqual([]);
  });

  it("uses secondary buttons only, because the primary style belongs to Pay and Continue", () => {
    const buttons = sources.flatMap((source) => scanJsxTags(source).filter((tag) => tag.name === "s-button"));

    expect(buttons.filter((tag) => !tag.attributes.some((attribute) => attribute.name === "variant" && attribute.valueText === '"secondary"'))).toEqual([]);
  });

  it("gives every request a 10 second timeout", () => {
    const callsTheNetwork = sources.some((source) => /\b(?:fetch|shopify\.query|shopify\.apply\w+Change)\(/.test(source));

    expect(!callsTheNetwork || sources.every((source) => source.includes(REQUEST_TIMEOUT_LITERAL))).toBe(true);
  });

  it("reads the result of every cart change and never shows Shopify's message", () => {
    const writers = sources.filter((source) => /shopify\.apply\w+Change\(/.test(source));

    expect(writers.filter((source) => !source.includes('result.type === "error"'))).toEqual([]);
    expect(writers.filter((source) => /result\.message/.test(source))).toEqual([]);
  });

  it("checks shopify.instructions before it offers a cart change", () => {
    const writers = sources.filter((source) => /shopify\.apply\w+Change\(/.test(source));

    expect(writers.filter((source) => !source.includes("shopify.instructions.value"))).toEqual([]);
  });

  it("type-checks against @shopify/ui-extensions for its target", () => {
    expect(typeCheckTemplate(entry)).toEqual([]);
  }, TYPE_CHECK_TIMEOUT_MS);

  it.each(details.targets.map(({ target, file }) => [target, file] as const))("builds a bundle of 64 KB or smaller after Brotli quality 11 for %s (EXT-PRF-01)", async (_target, file) => {
    expect(await measureBundleBytes(entry, file)).toBeLessThanOrEqual(BUNDLE_LIMIT_BYTES);
  });
});
