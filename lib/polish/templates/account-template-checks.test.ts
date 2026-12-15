import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants } from "node:zlib";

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
import { ACCOUNT_ORDER_ACTION_TEMPLATE } from "./account-order-action-template";
import { ACCOUNT_ORDER_STATUS_BLOCK_TEMPLATE } from "./account-order-status-block-template";
import { ACCOUNT_PROFILE_BLOCK_TEMPLATE } from "./account-profile-block-template";
import { type CustomerAccountExtensionDetails, type TemplateEntry } from "./catalogue";
import { readLocaleValues } from "./read-locale-values";
import { REGISTERED_TEMPLATES } from "./registered-templates";

type AccountTemplate = Extract<TemplateEntry, { surface: "customer-account" }>;

const ACCOUNT_TEMPLATES: AccountTemplate[] = [ACCOUNT_ORDER_STATUS_BLOCK_TEMPLATE, ACCOUNT_ORDER_ACTION_TEMPLATE, ACCOUNT_PROFILE_BLOCK_TEMPLATE];
const BANNED_WORDS = parseBannedWords(readBuiltBannedWordsJson());
const TEMPLATE_SOURCE_ROOT = fileURLToPath(new URL("../../../registry/extend-shopify/customer-account/", import.meta.url));
const REGISTRY_TARGET_PREFIX = "~/extensions/";
const BUNDLE_LIMIT_BYTES = 64 * 1024;
const BROTLI_BEST_QUALITY = 11;
// One TypeScript program per template takes about 3 seconds on a quiet machine and several times that when a build or another suite shares it.
const TYPE_CHECK_TIMEOUT_MS = 30_000;

type Flag = { ruleId: string; where: string };

function readDetails(entry: AccountTemplate): CustomerAccountExtensionDetails {
  return entry.extension;
}

function readSourceFolder(entry: AccountTemplate): string {
  return path.join(TEMPLATE_SOURCE_ROOT, entry.name);
}

/** The path of a built file inside its template's source folder: `~/extensions/<name>/src/MenuItem.tsx` becomes `src/MenuItem.tsx`. */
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
  return readLocaleValues(readBuiltFile(entry, readDetails(entry).localeFile)).map((text) => ({ text, role: roleByText.get(text) }));
}

function findCopyFlags(entry: AccountTemplate): Flag[] {
  const sampleStrings: CopyString[] = entry.sampleCopy.map((copy) => ({ text: copy.text, role: copy.role }));
  const reports = findCopyProblems({ strings: [...readLocaleStrings(entry), ...sampleStrings], bannedWords: BANNED_WORDS, surface: "customer-account" });
  return reports.flatMap((report) => report.problems.map((problem) => ({ ruleId: problem.ruleId, where: `${report.role ?? "text"} ${JSON.stringify(report.text)}` })));
}

function findDesignFlags(entry: AccountTemplate): Flag[] {
  return readDetails(entry).targets.flatMap(({ target, file }) =>
    checkExtensionDesign({ code: readBuiltFile(entry, file), target, surface: "customer-account", language: "tsx" }).flags.map((flag) => ({
      ruleId: flag.ruleId,
      where: `${file} line ${flag.line}: ${flag.found}`,
    })),
  );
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

/** The size Shopify measures: the bundle a store would load, minified with Preact included, then Brotli at quality 11. */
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
  const bundle = Buffer.from(result.outputFiles[0].contents);
  return brotliCompressSync(bundle, { params: { [constants.BROTLI_PARAM_QUALITY]: BROTLI_BEST_QUALITY } }).length;
}

describe.each(ACCOUNT_TEMPLATES.map((entry) => [entry.name, entry] as const))("customer account template %s", (_name, entry) => {
  const details = readDetails(entry);
  const keptRuleIds = new Set(entry.keptExceptions.map((exception) => exception.ruleId));
  const flags = [...findCopyFlags(entry), ...findDesignFlags(entry)];

  it("is registered", () => {
    expect(REGISTERED_TEMPLATES).toContain(entry);
  });

  it("ships the code of its source folder", () => {
    for (const { file } of details.targets) {
      expect(readBuiltFile(entry, file)).toBe(readFileSync(path.join(readSourceFolder(entry), toSourcePath(entry, file)), "utf8"));
    }
    expect(readBuiltFile(entry, details.localeFile)).toBe(readFileSync(path.join(readSourceFolder(entry), toSourcePath(entry, details.localeFile)), "utf8"));
  });

  it("names only customer account targets that Polish knows", () => {
    expect(details.targets.filter(({ target }) => findExtensionTarget(target)?.surface !== "customer-account")).toEqual([]);
  });

  it("repeats every locale value in its sample copy, and nothing else", () => {
    const localeTexts = new Set(readLocaleStrings(entry).map((string) => string.text));
    const sampleTexts = new Set(entry.sampleCopy.map((copy) => copy.text));

    expect([...localeTexts].filter((text) => !sampleTexts.has(text))).toEqual([]);
    expect([...sampleTexts].filter((text) => !localeTexts.has(text))).toEqual([]);
  });

  it("passes check_design for its own target and check_copy for its own words, with no flag", () => {
    expect(flags.filter((flag) => !keptRuleIds.has(flag.ruleId)).map((flag) => `${flag.ruleId} at ${flag.where}`)).toEqual([]);
  });

  it("draws only s-* elements and its own components, never a raw HTML element", () => {
    for (const { file } of details.targets) {
      const tags = scanJsxTags(readBuiltFile(entry, file));
      expect(tags.filter((tag) => /^[a-z]/.test(tag.name) && !tag.name.startsWith("s-")).map((tag) => tag.name)).toEqual([]);
    }
  });

  it("does not call buyerJourney.intercept and has no cart change, which a customer account has no cart for", () => {
    for (const { file } of details.targets) {
      expect(readBuiltFile(entry, file)).not.toMatch(/buyerJourney|applyCartLinesChange|applyMetafieldChange|applyNoteChange/);
    }
  });

  it("type-checks against @shopify/ui-extensions for each target", () => {
    expect(typeCheckTemplate(entry)).toEqual([]);
  }, TYPE_CHECK_TIMEOUT_MS);

  it.each(details.targets.map(({ target, file }) => [target, file] as const))("builds a bundle of 64 KB or smaller after Brotli quality 11 for %s (EXT-PRF-01)", async (_target, file) => {
    expect(await measureBundleBytes(entry, file)).toBeLessThanOrEqual(BUNDLE_LIMIT_BYTES);
  });
});

describe("the setup each customer account template tells its owner about", () => {
  it("asks for network_access exactly where the template calls an app server", () => {
    const needsNetwork = ACCOUNT_TEMPLATES.filter((entry) => readDetails(entry).capabilities.some((item) => item.capability === "network_access")).map((entry) => entry.name);
    const callsServer = ACCOUNT_TEMPLATES.filter((entry) =>
      readDetails(entry).targets.some(({ file }) => /https:\/\/app\.example\.com/.test(readBuiltFile(entry, file))),
    ).map((entry) => entry.name);

    expect(needsNetwork).toEqual(callsServer);
  });

  it("puts the capability in the config snippet that it lists", () => {
    for (const entry of ACCOUNT_TEMPLATES) {
      const details = readDetails(entry);
      for (const { capability } of details.capabilities) expect(details.configSnippet).toContain(`${capability} = true`);
    }
  });

  it("asks for customer_read_orders where the template reads the order with the Customer Account API", () => {
    const readsOrder = ACCOUNT_TEMPLATES.filter((entry) => readDetails(entry).targets.some(({ file }) => readBuiltFile(entry, file).includes("shopify://customer-account/api/")));

    expect(readsOrder.map((entry) => entry.name)).toEqual(["account-order-action"]);
    expect(readDetails(ACCOUNT_ORDER_ACTION_TEMPLATE).accessScopes).toEqual(["customer_read_orders"]);
  });

  it("says the merchant places the extension in the editor, and that protected customer data needs approval where orders are read", () => {
    for (const entry of ACCOUNT_TEMPLATES) expect(entry.notes.join(" ")).toContain("checkout and accounts editor");
    expect(ACCOUNT_ORDER_ACTION_TEMPLATE.notes.join(" ")).toContain("protected customer data");
    expect(ACCOUNT_ORDER_STATUS_BLOCK_TEMPLATE.notes.join(" ")).toContain("Protected customer data");
  });
});
