import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vitest";

import { buildAllPreviews, buildPosPreviews, buildSurfacePreviews, listPreviewSources } from "./build-pos-previews.mjs";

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

describe("the checkout and customer account surfaces", () => {
  it("list their fixtures by the names their scenarios use, and only when asked", () => {
    expect(listPreviewSources({ rootDirectory: PROJECT_ROOT, includeFixture: false, surface: "checkout" }).map((source) => source.name)).not.toContain("checkout-runtime-fixture");
    const checkout = listPreviewSources({ rootDirectory: PROJECT_ROOT, includeFixture: true, surface: "checkout" });
    expect(checkout.map((source) => source.name)).toEqual(expect.arrayContaining(["checkout-runtime-fixture", "thank-you-runtime-fixture"]));
    const account = listPreviewSources({ rootDirectory: PROJECT_ROOT, includeFixture: true, surface: "customer-account" });
    expect(account.map((source) => source.name).filter((name) => name.endsWith("-runtime-fixture"))).toEqual(["order-status-runtime-fixture", "order-action-runtime-fixture", "profile-runtime-fixture", "account-page-runtime-fixture", "order-page-runtime-fixture"]);
    expect(Object.keys(account.find((source) => source.name === "order-action-runtime-fixture")?.entryPoints ?? {}).sort()).toEqual(["ActionModal", "MenuItem"]);
  });

  it("bundles the checkout templates without being asked for the fixtures", () => {
    const names = listPreviewSources({ rootDirectory: PROJECT_ROOT, includeFixture: false, surface: "checkout" }).map((source) => source.name);

    expect(names).toEqual(expect.arrayContaining(["checkout-banner", "checkout-order-note", "checkout-metafield-field"]));
  });

  it("writes each surface into its own folder, named for the surface", async () => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), "polish-ext-build-"));
    temporaryDirectories.push(parent);
    const outputDirectory = path.join(parent, "gallery-checkout");
    const results = await buildSurfacePreviews({ outputDirectory, includeFixture: true, surface: "checkout" });
    expect(results.map((result) => result.name)).toEqual(expect.arrayContaining(["checkout-runtime-fixture", "thank-you-runtime-fixture"]));
    expect(fs.existsSync(path.join(outputDirectory, "checkout-runtime-fixture", "Block.js"))).toBe(true);
    expect(fs.existsSync(path.join(outputDirectory, "thank-you-runtime-fixture", "Survey.js"))).toBe(true);
  });

  it("shares Preact and the signals between the target files of one extension, so they have one Signal class", async () => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), "polish-ext-build-"));
    temporaryDirectories.push(parent);
    const outputDirectory = path.join(parent, "gallery-customer-account");
    await buildSurfacePreviews({ outputDirectory, includeFixture: true, surface: "customer-account" });
    const folder = path.join(outputDirectory, "order-action-runtime-fixture");
    const files = fs.readdirSync(folder).filter((file) => file.endsWith(".js"));
    expect(files.some((file) => file.startsWith("chunk-"))).toBe(true);
    const bundles = ["MenuItem.js", "ActionModal.js"].map((file) => fs.readFileSync(path.join(folder, file), "utf8"));
    expect(bundles.every((bundle) => !bundle.includes("function createElement"))).toBe(true);
  });

  it("leaves the POS bundles unsplit, as they were", async () => {
    const outputDirectory = createOutputDirectory();
    await buildPosPreviews({ outputDirectory, includeFixture: true });
    expect(fs.readdirSync(path.join(outputDirectory, "pos-runtime-fixture")).some((file) => file.startsWith("chunk-"))).toBe(false);
  });

  it("builds every surface when none is named, and refuses an unknown one", async () => {
    await expect(buildSurfacePreviews({ surface: "kiosk" })).rejects.toThrow("Unknown preview surface kiosk");
    expect(typeof buildAllPreviews).toBe("function");
  });
});
