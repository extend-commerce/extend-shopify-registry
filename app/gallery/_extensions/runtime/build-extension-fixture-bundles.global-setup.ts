import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import type { TestProject } from "vitest/node";

import { buildSurfacePreviews } from "../../../../scripts/build-pos-previews.mjs";

const SURFACES = ["checkout", "customer-account"] as const;

// esbuild refuses to start inside jsdom, so the bundles are built once here, in plain Node,
// and the jsdom tests import them by URL.
export default async function buildExtensionFixtureBundles(project: TestProject): Promise<() => void> {
  // Inside node_modules, so Vitest hands the bundle to Node's own loader instead of trying to transform it.
  const buildDirectory = path.join(process.cwd(), "node_modules", ".cache", "polish-extension-fixtures");
  const bundleUrls: Record<string, string> = {};
  for (const surface of SURFACES) {
    const outputDirectory = path.join(buildDirectory, `gallery-${surface}`);
    const results = await buildSurfacePreviews({ outputDirectory, includeFixture: true, surface });
    for (const { name } of results) bundleUrls[name] = `${pathToFileURL(path.join(outputDirectory, name)).href}/`;
  }
  project.provide("extensionFixtureBundleUrls", bundleUrls);
  return () => fs.rmSync(buildDirectory, { recursive: true, force: true });
}
