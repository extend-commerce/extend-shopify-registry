import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { build } from "esbuild";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(SCRIPT_DIRECTORY, "..");
const SHIM_FILE = path.join("app", "gallery", "_pos", "runtime", "preact-shim.ts");
const TARGET_FILE_PATTERN = /\.(?:jsx|tsx|js|ts)$/;

/**
 * Where each surface's templates and its throwaway test fixtures live. A fixture is an extension of its own, because
 * its bundle folder is named for the scenario that runs it. `isSplit` puts what the target files of one extension
 * share (Preact, `@preact/signals`) into chunks. Those surfaces have two targets that draw at once, such as an order
 * action button and its modal, and two copies of the `Signal` class would leave one of them without re-renders.
 * POS stays unsplit, so its bundles do not change.
 */
const SURFACES = {
  pos: {
    outputDirectoryName: "gallery-pos",
    isSplit: false,
    templateDirectory: path.join("registry", "extend-shopify", "pos"),
    fixtures: [{ directory: path.join("tests", "fixtures", "pos-extension"), name: "pos-runtime-fixture" }],
  },
  checkout: {
    outputDirectoryName: "gallery-checkout",
    isSplit: true,
    templateDirectory: path.join("registry", "extend-shopify", "checkout"),
    fixtures: [
      { directory: path.join("tests", "fixtures", "checkout-extension"), name: "checkout-runtime-fixture" },
      { directory: path.join("tests", "fixtures", "thank-you-extension"), name: "thank-you-runtime-fixture" },
    ],
  },
  "customer-account": {
    outputDirectoryName: "gallery-customer-account",
    isSplit: true,
    templateDirectory: path.join("registry", "extend-shopify", "customer-account"),
    fixtures: [
      { directory: path.join("tests", "fixtures", "order-status-extension"), name: "order-status-runtime-fixture" },
      { directory: path.join("tests", "fixtures", "order-action-extension"), name: "order-action-runtime-fixture" },
      { directory: path.join("tests", "fixtures", "profile-extension"), name: "profile-runtime-fixture" },
      { directory: path.join("tests", "fixtures", "account-page-extension"), name: "account-page-runtime-fixture" },
      { directory: path.join("tests", "fixtures", "order-page-extension"), name: "order-page-runtime-fixture" },
    ],
  },
};

const SURFACE_NAMES = Object.keys(SURFACES);

/**
 * @typedef {object} PreviewSource One extension whose target files get bundled.
 * @property {string} name The template name, which is also the folder under the surface's `public/gallery-*` folder.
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
 * Every extension to bundle for a surface: each template, and the throwaway test fixtures when asked for. A template's
 * target files are the files in its `src/` folder, which is where Shopify's scaffolds put them.
 *
 * @param {{ rootDirectory: string, includeFixture: boolean, surface?: keyof typeof SURFACES }} options
 * @returns {PreviewSource[]}
 */
export function listPreviewSources({ rootDirectory, includeFixture, surface = "pos" }) {
  const config = readSurface(surface);
  const templateRoot = path.join(rootDirectory, config.templateDirectory);
  const templateNames = fs.existsSync(templateRoot) ? fs.readdirSync(templateRoot).filter((entry) => fs.statSync(path.join(templateRoot, entry)).isDirectory()) : [];
  const templates = templateNames.map((name) => ({ name, entryPoints: listTargetFiles(path.join(templateRoot, name, "src")) }));
  const fixtures = includeFixture ? config.fixtures.map(({ directory, name }) => ({ name, entryPoints: listTargetFiles(path.join(rootDirectory, directory, "src")) })) : [];
  return [...templates, ...fixtures];
}

/**
 * @param {string} surface
 * @returns {(typeof SURFACES)[keyof typeof SURFACES]}
 */
function readSurface(surface) {
  const config = SURFACES[surface];
  if (!config) throw new Error(`Unknown preview surface ${surface}. Known: ${Object.keys(SURFACES).join(", ")}.`);
  return config;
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
 * @param {{ rootDirectory?: string, outputDirectory?: string, includeFixture?: boolean, surface?: keyof typeof SURFACES }} [options]
 * @returns {Promise<{ name: string, files: string[] }[]>}
 */
export async function buildSurfacePreviews({ rootDirectory = PROJECT_ROOT, outputDirectory, includeFixture = false, surface = "pos" } = {}) {
  const config = readSurface(surface);
  const resolvedOutput = outputDirectory ?? path.join(rootDirectory, "public", config.outputDirectoryName);
  // The folder is emptied before every build, so refuse any folder that is not the build output.
  if (path.basename(resolvedOutput) !== config.outputDirectoryName) throw new Error(`Refusing to empty ${resolvedOutput}: the build output folder is named ${config.outputDirectoryName}.`);
  fs.rmSync(resolvedOutput, { recursive: true, force: true });

  const shimPath = path.join(rootDirectory, SHIM_FILE);
  const results = [];
  for (const source of listPreviewSources({ rootDirectory, includeFixture, surface })) {
    if (Object.keys(source.entryPoints).length === 0) continue;
    const outdir = path.join(resolvedOutput, source.name);
    await build({
      entryPoints: source.entryPoints,
      outdir,
      bundle: true,
      format: "esm",
      splitting: config.isSplit,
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

/** The POS build. Its output folder and the files in it stay what they were before the other surfaces existed. */
export async function buildPosPreviews(options = {}) {
  return buildSurfacePreviews({ ...options, surface: "pos" });
}

/** Every surface, each into its own `public/gallery-*` folder. */
export async function buildAllPreviews({ includeFixture = false } = {}) {
  const built = [];
  for (const surface of SURFACE_NAMES) built.push({ surface, results: await buildSurfacePreviews({ includeFixture, surface }) });
  return built;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const includeFixture = process.argv.includes("--with-fixture");
  const surface = readCliSurface(process.argv);
  const built = surface ? [{ surface, results: await buildSurfacePreviews({ includeFixture, surface }) }] : await buildAllPreviews({ includeFixture });
  for (const { surface: builtSurface, results } of built) console.log(`Bundled ${results.length} ${builtSurface} preview extension(s): ${results.map((result) => result.name).join(", ") || "none"}`);
}

/**
 * The one surface named by `--surface`, or undefined to build all of them.
 * @param {string[]} argv
 * @returns {keyof typeof SURFACES | undefined}
 */
function readCliSurface(argv) {
  const flag = argv.indexOf("--surface");
  if (flag === -1) return undefined;
  const surface = argv[flag + 1];
  readSurface(surface);
  return surface;
}
