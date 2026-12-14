import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { connectPolishClient, type PolishClient } from "./polish-client";

let client: PolishClient;

beforeAll(async () => {
  client = await connectPolishClient(inject("mcpUrl"));
});

afterAll(async () => {
  await client.close();
});

describe("list_templates for POS, called the way an agent calls it", () => {
  it("lists the smart grid tile with its targets", async () => {
    const { text, isError } = await client.callTool("list_templates", { surface: "pos" });

    expect(isError).toBe(false);
    expect(text.startsWith("Surface: pos\n\n")).toBe(true);
    expect(text).toContain("pos-smart-grid-tile");
    expect(text).toContain("pos.home.tile.render");
    expect(text).toContain("pos.home.modal.render");
  });

  it("keeps the POS template out of the admin list", async () => {
    const { text } = await client.callTool("list_templates", { surface: "admin" });

    expect(text).not.toContain("pos-smart-grid-tile");
  });
});

describe("get_template for the POS smart grid tile, called the way an agent calls it", () => {
  async function getPosTemplate(): Promise<string> {
    const { text, isError } = await client.callTool("get_template", { name: "pos-smart-grid-tile" });
    expect(isError).toBe(false);
    return text;
  }

  it("returns the two code files, the locale file and the config snippet", async () => {
    const text = await getPosTemplate();

    expect(text).toContain("\nSurface: pos\n");
    expect(text).toContain("~/extensions/pos-smart-grid-tile/src/Tile.tsx");
    expect(text).toContain("~/extensions/pos-smart-grid-tile/src/Modal.tsx");
    expect(text).toContain("~/extensions/pos-smart-grid-tile/locales/en.default.json");
    expect(text).toContain("shopify.extension.toml");
    expect(text).toContain('target = "pos.home.tile.render"');
    expect(text).toContain("shopify.action.presentModal()");
  });

  it("tells the agent to validate each file against its own target and then run both checks for POS", async () => {
    const text = await getPosTemplate();

    expect(text).toContain('extensionTarget: "pos.home.tile.render"');
    expect(text).toContain('extensionTarget: "pos.home.modal.render"');
    expect(text).toContain("`check_copy` with `surface: \"pos\"`");
    expect(text).toContain("`check_design` with `surface: \"pos\"` and `target: \"pos.home.tile.render\"`");
    expect(text).toContain("`check_design` with `surface: \"pos\"` and `target: \"pos.home.modal.render\"`");
  });

  it("says the template needs no registry components", async () => {
    const text = await getPosTemplate();

    expect(text).toContain("POS extensions cannot use registry components");
  });
});

describe("get_template for the POS detail block, called the way an agent calls it", () => {
  async function getDetailBlock(): Promise<string> {
    const { text, isError } = await client.callTool("get_template", { name: "pos-detail-block" });
    expect(isError).toBe(false);
    return text;
  }

  it("lists the detail block for POS with its target", async () => {
    const { text } = await client.callTool("list_templates", { surface: "pos" });

    expect(text).toContain("pos-detail-block");
    expect(text).toContain("pos.customer-details.block.render");
  });

  it("returns the block file, the locale file and the config snippet, with the Direct API call in the code", async () => {
    const text = await getDetailBlock();

    expect(text).toContain("~/extensions/pos-detail-block/src/Block.tsx");
    expect(text).toContain("~/extensions/pos-detail-block/locales/en.default.json");
    expect(text).toContain('target = "pos.customer-details.block.render"');
    expect(text).toContain("shopify:admin/api/graphql.json");
  });

  it("tells the agent to validate the file against its block target and check it for POS", async () => {
    const text = await getDetailBlock();

    expect(text).toContain('extensionTarget: "pos.customer-details.block.render"');
    expect(text).toContain("`check_design` with `surface: \"pos\"` and `target: \"pos.customer-details.block.render\"`");
  });

  it("check_design for POS flags an s-spinner added to the block", async () => {
    const code = '<s-pos-block heading="Loyalty"><s-spinner /></s-pos-block>';

    const { text } = await client.callTool("check_design", { code, language: "tsx", surface: "pos", target: "pos.customer-details.block.render" });

    expect(text).toContain("POS-TGT-01");
    expect(text).toContain("s-spinner");
  });
});
