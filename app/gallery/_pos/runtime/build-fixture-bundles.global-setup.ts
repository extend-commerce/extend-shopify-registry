import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import type { TestProject } from "vitest/node";

import { buildPosPreviews } from "../../../../scripts/build-pos-previews.mjs";

// esbuild refuses to start inside jsdom, so the bundles are built once here, in plain Node,
// and the jsdom tests import them by URL.
export default async function buildFixtureBundles(project: TestProject): Promise<() => void> {
  // Inside node_modules, so Vitest hands the bundle to Node's own loader instead of trying to transform it.
  const buildDirectory = path.join(process.cwd(), "node_modules", ".cache", "polish-pos-fixture");
  const outputDirectory = path.join(buildDirectory, "gallery-pos");
  await buildPosPreviews({ outputDirectory, includeFixture: true });
  project.provide("posFixtureBundleUrl", `${pathToFileURL(path.join(outputDirectory, "pos-runtime-fixture")).href}/`);
  return () => fs.rmSync(buildDirectory, { recursive: true, force: true });
}
