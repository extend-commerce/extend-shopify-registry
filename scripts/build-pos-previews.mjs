import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { build } from "esbuild";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(SCRIPT_DIRECTORY, "..");
const OUTPUT_DIRECTORY_NAME = "gallery-pos";
const TEMPLATE_DIRECTORY = path.join("registry", "extend-shopify", "pos");
const FIXTURE_DIRECTORY = path.join("tests", "fixtures", "pos-extension");
const FIXTURE_NAME = "pos-runtime-fixture";
const SHIM_FILE = path.join("app", "gallery", "_pos", "runtime", "preact-shim.ts");
const TARGET_FILE_PATTERN = /\.(?:jsx|tsx|js|ts)$/;

/**
 * @typedef {object} PreviewSource One extension whose target files get bundled.
 * @property {string} name The template name, which is also the folder under `public/gallery-pos/`.
 * @property {Record<string, string>} entryPoints Output name (the file's name without its extension) to the absolute path of the target file.
 */

/**
 * @param {string} sourceDirectory The `src/` folder of an extension.
 * @returns {Record<string, string>}
 */
function listTargetFiles(sourceDirectory) {
  if (!fs.existsSync(sourceDirectory)) return {};
  const files = fs.readdirSync(sourceDirectory).filter((file) => TARGET_FILE_PATTERN.test(file) && !/\.test\./.test(file));
  return Object.fromEntries(files.map((file) => [path.parse(file).name, path.join(sourceDirectory, file)]));
}

/**
 * Every extension to bundle: each POS template, and the throwaway test fixture when asked for. A template's
 * target files are the files in its `src/` folder, which is where Shopify's scaffolds put them.
 *
 * @param {{ rootDirectory: string, includeFixture: boolean }} options
 * @returns {PreviewSource[]}
 */
export function listPreviewSources({ rootDirectory, includeFixture }) {
  const templateRoot = path.join(rootDirectory, TEMPLATE_DIRECTORY);
  const templateNames = fs.existsSync(templateRoot) ? fs.readdirSync(templateRoot).filter((entry) => fs.statSync(path.join(templateRoot, entry)).isDirectory()) : [];
  const templates = templateNames.map((name) => ({ name, entryPoints: listTargetFiles(path.join(templateRoot, name, "src")) }));
  const fixture = includeFixture ? [{ name: FIXTURE_NAME, entryPoints: listTargetFiles(path.join(rootDirectory, FIXTURE_DIRECTORY, "src")) }] : [];
  return [...templates, ...fixture];
}

/**
 * Swaps the `preact` import of an extension for the preview shim, which redirects `render(..., document.body)`
 * to the host's mount. The shim's own import of `preact` and everything else resolves to the real package.
 *
 * @param {string} shimPath
 * @returns {import("esbuild").Plugin}
 */
export function createPreactShimPlugin(shimPath) {
  return {
    name: "polish-preact-shim",
    setup(buildContext) {
      buildContext.onResolve({ filter: /^preact$/ }, (args) => {
        // The lookup below comes back through this hook, and must reach esbuild's own resolution.
        if (args.pluginData?.isShimLookup) return undefined;
        if (args.importer !== shimPath) return { path: shimPath };
        return buildContext.resolve("preact", { kind: args.kind, resolveDir: args.resolveDir, pluginData: { isShimLookup: true } });
      });
    },
  };
}

/**
 * Bundles every extension target file into one ES module under `public/gallery-pos/<name>/`. The directory is
 * git-ignored and built by `predev` and `prebuild`.
 *
 * @param {{ rootDirectory?: string, outputDirectory?: string, includeFixture?: boolean }} [options]
 * @returns {Promise<{ name: string, files: string[] }[]>}
 */
export async function buildPosPreviews({ rootDirectory = PROJECT_ROOT, outputDirectory = path.join(rootDirectory, "public", OUTPUT_DIRECTORY_NAME), includeFixture = false } = {}) {
  // The folder is emptied before every build, so refuse any folder that is not the build output.
  if (path.basename(outputDirectory) !== OUTPUT_DIRECTORY_NAME) throw new Error(`Refusing to empty ${outputDirectory}: the build output folder is named ${OUTPUT_DIRECTORY_NAME}.`);
  fs.rmSync(outputDirectory, { recursive: true, force: true });

  const shimPath = path.join(rootDirectory, SHIM_FILE);
  const results = [];
  for (const source of listPreviewSources({ rootDirectory, includeFixture })) {
    if (Object.keys(source.entryPoints).length === 0) continue;
    const outdir = path.join(outputDirectory, source.name);
    await build({
      entryPoints: source.entryPoints,
      outdir,
      bundle: true,
      format: "esm",
      platform: "browser",
      target: "es2022",
      jsx: "automatic",
      jsxImportSource: "preact",
      sourcemap: "linked",
      logLevel: "silent",
      define: { "process.env.NODE_ENV": '"development"' },
      plugins: [createPreactShimPlugin(shimPath)],
    });
    results.push({ name: source.name, files: Object.keys(source.entryPoints).map((entry) => `${entry}.js`) });
  }
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = await buildPosPreviews({ includeFixture: process.argv.includes("--with-fixture") });
  console.log(`Bundled ${results.length} POS preview extension(s): ${results.map((result) => result.name).join(", ") || "none"}`);
}
