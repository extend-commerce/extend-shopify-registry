import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { connectPolishClient, type PolishClient } from "./polish-client";

let client: PolishClient;

beforeAll(async () => {
  client = await connectPolishClient(inject("mcpUrl"));
});

afterAll(async () => {
  await client.close();
});

describe.each([
  ["checkout", "purchase.checkout.block.render"],
  ["customer-account", "customer-account.order-status.block.render"],
] as const)("check_design and check_copy for %s", (surface, target) => {
  it("flags a React import and a raw element, and does not run an admin design check", async () => {
    const { text, isError } = await client.callTool("check_design", {
      code: 'import { render } from "react-dom";\nexport function Offer() { return <div className="offer">Add gift wrap</div>; }',
      language: "tsx",
      surface,
      target,
    });

    expect(isError).toBe(false);
    expect(text.startsWith(`Surface: ${surface}\n\n`)).toBe(true);
    expect(text).toContain("EXT-PRE-01");
    expect(text).toContain("EXT-TGT-13");
    expect(text).not.toContain("DES-");
    expect(text).toContain(`surface "${surface}"`);
  });

  it("check_copy applies the buyer copy rules and still flags a banned word", async () => {
    const { text, isError } = await client.callTool("check_copy", {
      strings: [
        { text: "Create Purchase Order", role: "heading" },
        { text: "Saved successfully", role: "toast" },
      ],
      surface,
    });

    expect(isError).toBe(false);
    expect(text).toContain("GRM-02");
    expect(text).toContain("BANNED-WORD");
    expect(text).not.toContain("POS-ACT-01");
  });
});
