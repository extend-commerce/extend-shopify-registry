import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vitest";

import { buildPosPreviews, listPreviewSources } from "./build-pos-previews.mjs";

const PROJECT_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const temporaryDirectories = [];

function createOutputDirectory() {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "polish-pos-build-"));
  temporaryDirectories.push(parent);
  return path.join(parent, "gallery-pos");
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) fs.rmSync(directory, { recursive: true, force: true });
});

describe("listPreviewSources", () => {
  it("lists the test fixture's target files only when asked", () => {
    expect(listPreviewSources({ rootDirectory: PROJECT_ROOT, includeFixture: false }).map((source) => source.name)).not.toContain("pos-runtime-fixture");
    const fixture = listPreviewSources({ rootDirectory: PROJECT_ROOT, includeFixture: true }).find((source) => source.name === "pos-runtime-fixture");
    expect(Object.keys(fixture?.entryPoints ?? {}).sort()).toEqual(["Modal", "Tile"]);
  });
});

describe("buildPosPreviews", () => {
  it("writes one ES module per target file under a folder named for the extension", async () => {
    const outputDirectory = createOutputDirectory();
    await buildPosPreviews({ outputDirectory, includeFixture: true });
    const folder = path.join(outputDirectory, "pos-runtime-fixture");
    expect(fs.readdirSync(folder).filter((file) => file.endsWith(".js")).sort()).toEqual(["Modal.js", "Tile.js"]);
  });

  it("bundles the preact shim, which is what reads the host's mount", async () => {
    const outputDirectory = createOutputDirectory();
    await buildPosPreviews({ outputDirectory, includeFixture: true });
    const bundle = fs.readFileSync(path.join(outputDirectory, "pos-runtime-fixture", "Tile.js"), "utf8");
    expect(bundle).toContain("__polishPosHost");
    expect(bundle.match(/var render = \(vnode, parent\)/g)).toHaveLength(1);
  });

  it("builds nothing for the fixture when it is not asked for", async () => {
    const outputDirectory = createOutputDirectory();
    const results = await buildPosPreviews({ outputDirectory, includeFixture: false });
    expect(results.map((result) => result.name)).not.toContain("pos-runtime-fixture");
    expect(fs.existsSync(path.join(outputDirectory, "pos-runtime-fixture"))).toBe(false);
  });

  it("refuses to empty a folder that is not the build output", async () => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), "polish-pos-build-"));
    temporaryDirectories.push(parent);
    await expect(buildPosPreviews({ outputDirectory: parent })).rejects.toThrow("Refusing to empty");
  });
});
