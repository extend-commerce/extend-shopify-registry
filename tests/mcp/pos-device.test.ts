import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { connectPolishClient, type PolishClient } from "./polish-client";

let client: PolishClient;

beforeAll(async () => {
  client = await connectPolishClient(inject("mcpUrl"));
});

afterAll(async () => {
  await client.close();
});

describe("start_here for POS, called the way an agent calls it", () => {
  it("starts with the surface line and gives the nine-step workflow", async () => {
    const { text, isError } = await client.callTool("start_here", { surface: "pos" });

    expect(isError).toBe(false);
    expect(text.startsWith("Surface: pos\n\n# Start here")).toBe(true);
    expect(text.match(/^[1-9]\. /gm)?.slice(0, 9)).toHaveLength(9);
    expect(text).toContain("`learn_shopify_api` with `api: \"pos-ui\"` and `version: \"2026-10\"`");
    expect(text).toContain("the file's exact `extensionTarget`");
  });

  it("adds no admin footer and no Other surfaces line", async () => {
    const { text } = await client.callTool("start_here", { surface: "pos" });

    expect(text).not.toContain("No surface given");
    expect(text).not.toContain("Other surfaces");
  });
});

describe("get_rules for POS device, feedback and checklists", () => {
  it("returns the POS device rules and no admin rule", async () => {
    const { text } = await client.callTool("get_rules", { topic: "pos device", surface: "pos" });

    expect(text.startsWith("Surface: pos\n\n")).toBe(true);
    expect(text.match(/^## POS-/gm)).toHaveLength(25);
  });

  it("returns the POS errors rules, with the toast decision", async () => {
    const { text } = await client.callTool("get_rules", { topic: "errors", surface: "pos" });

    expect(text.match(/^## POS-FDB-/gm)).toHaveLength(19);
    expect(text).toContain("An error staff must act on goes in a banner or a modal.");
    expect(text).not.toMatch(/^## ERR-/m);
  });

  it("returns the POS empty state rules", async () => {
    const { text } = await client.callTool("get_rules", { topic: "empty states", surface: "pos" });

    expect(text.match(/^## POS-FDB-/gm)).toHaveLength(4);
  });

  it("returns the 12 copy and 10 design POS checklist questions", async () => {
    const { text } = await client.callTool("get_rules", { topic: "checklists", surface: "pos" });

    expect(text).toContain("12. Does it still read right with long names, and with zero, one and many items?");
    expect(text).toContain("10. Has it been looked at on a device with the POS app?");
    expect(text).toContain("Does `validate` pass for every file");
  });

  it("leaves the POS rules out of admin answers", async () => {
    const errors = await client.callTool("get_rules", { topic: "errors", surface: "admin" });
    const device = await client.callTool("get_rules", { topic: "pos device", surface: "admin" });

    expect(errors.text).not.toContain("POS-");
    expect(device.text).toContain('There are no admin rules for the topic "pos device".');
  });
});

describe("check_design for POS device and feedback rules", () => {
  function checkDesign(code: string): Promise<{ isError: boolean; text: string }> {
    return client.callTool("check_design", { code, surface: "pos" });
  }

  it("flags a percentage stack in a scroll box", async () => {
    const { text } = await checkDesign('<s-scroll-box>\n  <s-stack inlineSize="50%" />\n</s-scroll-box>');

    expect(text).toContain("POS-TCH-07 at line 2, column 3");
  });

  it("flags an s-badge that holds a tag", async () => {
    const { text } = await checkDesign('<s-badge><s-icon type="check" /></s-badge>');

    expect(text).toContain("POS-FDB-12");
  });

  it("flags an empty state graphic that is not an allowed icon", async () => {
    const { text } = await checkDesign('<s-empty-state><s-icon slot="graphic" type="cart" /></s-empty-state>');

    expect(text).toContain("POS-FDB-17");
  });
});
