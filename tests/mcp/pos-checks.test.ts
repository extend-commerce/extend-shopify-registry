import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { connectPolishClient, type PolishClient } from "./polish-client";

const POS_CHECKLIST_REMINDER = "Still answer the POS design checklist";

let client: PolishClient;

beforeAll(async () => {
  client = await connectPolishClient(inject("mcpUrl"));
});

afterAll(async () => {
  await client.close();
});

function checkPosDesign(code: string, target?: string): Promise<{ isError: boolean; text: string }> {
  return client.callTool("check_design", { code, surface: "pos", ...(target === undefined ? {} : { target }) });
}

describe("check_design for POS, called the way an agent calls it", () => {
  it("starts with the surface line and ends with the POS checklist reminder", async () => {
    const { text, isError } = await checkPosDesign('<s-tile heading={shopify.i18n.translate("apply")} />', "pos.home.tile.render");

    expect(isError).toBe(false);
    expect(text.startsWith("Surface: pos\n\n")).toBe(true);
    expect(text).toContain(POS_CHECKLIST_REMINDER);
  });

  it("runs no admin CSS check on POS code", async () => {
    const { text } = await checkPosDesign('<s-tile style={{ transition: "all 1s ease-in" }} />', "pos.home.tile.render");

    expect(text).not.toContain("DES-");
  });

  it("flags a second s-tile at its line and column", async () => {
    const { text } = await checkPosDesign("<>\n  <s-tile />\n  <s-tile />\n</>", "pos.home.tile.render");

    expect(text).toContain("POS-TGT-02 at line 3, column 3");
  });

  it("flags a 15th component in a block target", async () => {
    const code = "<s-pos-block><s-badge /><s-box /><s-button /><s-date-picker /><s-date-spinner /><s-heading /><s-icon /><s-image /><s-modal heading=\"a\" /><s-section /><s-stack /><s-text /><s-time-picker /><s-spinner /></s-pos-block>";

    const { text } = await checkPosDesign(code, "pos.customer-details.block.render");

    expect(text).toContain("POS-TGT-01");
    expect(text).toContain("<s-spinner>");
  });

  it("flags a React import and names the skipped checks when no target is given", async () => {
    const { text } = await checkPosDesign('import { useState } from "react";');

    expect(text).toContain("POS-TGT-12 at line 1, column 27");
    expect(text).toContain("No target given, so the allowed components, one tile, one menu item button and target-only API checks were skipped.");
  });

  it("flags text written in the code, and passes a translate call", async () => {
    const written = await checkPosDesign('<s-text>Loading customer</s-text>');
    const translated = await checkPosDesign('<s-text>{shopify.i18n.translate("loading")}</s-text>');

    expect(written.text).toContain("POS-CPY-05 at line 1, column 9");
    expect(translated.text).not.toContain("POS-CPY-05");
  });

  it("flags a modal with no heading and a secret-shaped token", async () => {
    const code = `const key = "${["shp", "at_", "0123456789abcdef".repeat(2)].join("")}";\nconst view = <s-modal id="a" />;`;

    const { text } = await checkPosDesign(code, "pos.home.modal.render");

    expect(text).toContain("POS-TGT-11 at line 1, column 14");
    expect(text).toContain("POS-MOD-02 at line 2, column 14");
  });

  it("flags a div, and a style attribute, as POS-VIS-03", async () => {
    const { text } = await checkPosDesign('<div style={{ color: "red" }}><s-text>a</s-text></div>', "pos.home.modal.render");

    expect(text).toContain("POS-VIS-03 at line 1, column 1");
    expect(text).toContain("<div> is an HTML element");
  });

  it("flags a whole CSS file once, when the language is css", async () => {
    const { text, isError } = await client.callTool("check_design", { code: ".a { color: red; }", language: "css", surface: "pos" });

    expect(isError).toBe(false);
    expect(text.match(/^\d+\. POS-/gm)).toHaveLength(1);
    expect(text).toContain("POS-VIS-03 at line 1, column 1");
    expect(text).not.toContain("No target given");
  });

  it("flags a button that starts async work with no loading, and a modal nothing opens", async () => {
    const code = '<s-page heading={shopify.i18n.translate("a")}>\n  <s-button onClick={async () => {}}>{shopify.i18n.translate("b")}</s-button>\n  <s-modal id="m" heading={shopify.i18n.translate("c")} />\n</s-page>';

    const { text } = await checkPosDesign(code, "pos.home.modal.render");

    expect(text).toContain("POS-ACT-04 at line 2, column 3");
    expect(text).toContain("POS-ACT-08 at line 3, column 3");
  });

  it("still works when the target is sent with the admin surface, and changes nothing there", async () => {
    const code = ".a { transition: all 1s; }";
    const withTarget = await client.callTool("check_design", { code, language: "css", surface: "admin", target: "pos.home.tile.render" });
    const withoutTarget = await client.callTool("check_design", { code, language: "css", surface: "admin" });

    expect(withTarget).toEqual(withoutTarget);
  });
});

describe("get_rules for the POS targets topic, called the way an agent calls it", () => {
  it("returns the 43 POS rules for surface pos", async () => {
    const { text, isError } = await client.callTool("get_rules", { topic: "pos targets", surface: "pos" });

    expect(isError).toBe(false);
    expect(text.startsWith("Surface: pos\n\n# POS targets rules")).toBe(true);
    expect(text.match(/^## POS-/gm)).toHaveLength(43);
    expect(text).not.toContain("Surfaces:");
  });

  it("says there are no admin rules in the topic when surface is omitted, and names the topics that have some", async () => {
    const { text } = await client.callTool("get_rules", { topic: "pos targets" });

    expect(text).toContain('There are no admin rules for the topic "pos targets". Topics with admin rules: copy, design, layout');
  });
});

describe("get_rules for the POS components topic and the forms topic, called the way an agent calls it", () => {
  it("returns the 55 POS components rules for surface pos", async () => {
    const { text, isError } = await client.callTool("get_rules", { topic: "pos components", surface: "pos" });

    expect(isError).toBe(false);
    expect(text.startsWith("Surface: pos\n\n# POS components rules")).toBe(true);
    expect(text.match(/^## POS-/gm)).toHaveLength(55);
    expect(text).not.toContain("Surfaces:");
  });

  it("returns only the 15 POS rules of the forms topic for surface pos, and only the admin rules for admin", async () => {
    const pos = await client.callTool("get_rules", { topic: "forms", surface: "pos" });
    const admin = await client.callTool("get_rules", { topic: "forms", surface: "admin" });

    expect(pos.text.match(/^## POS-FRM-/gm)).toHaveLength(15);
    expect(pos.text).not.toMatch(/^## FRM-/m);
    expect(admin.text).not.toContain("POS-FRM-");
  });
});
