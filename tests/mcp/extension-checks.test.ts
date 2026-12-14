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

describe("check_design for checkout and customer accounts, the rules added after the first version", () => {
  it("flags a component the target does not allow, a secret and a buyerJourney.intercept call on checkout", async () => {
    const { text, isError } = await client.callTool("check_design", {
      code: [
        `const apiKey = "${["sk_live", "0123456789abcdef0123"].join("_")}";`,
        "const { intercept } = shopify.buyerJourney;",
        "render(<s-page heading={title}></s-page>, document.body);",
      ].join("\n"),
      language: "tsx",
      surface: "checkout",
      target: "purchase.checkout.block.render",
    });

    expect(isError).toBe(false);
    expect(text).toContain("EXT-TGT-15");
    expect(text).toContain("EXT-PRV-09");
    expect(text).toContain("EXT-BLK-02");
  });

  it("says a customer account target does not fit surface checkout, and runs no page root check", async () => {
    const { text, isError } = await client.callTool("check_design", {
      code: "render(<s-stack>{content}</s-stack>, document.body);",
      language: "tsx",
      surface: "checkout",
      target: "customer-account.page.render",
    });

    expect(isError).toBe(false);
    expect(text).toContain('does not fit surface "checkout"');
    expect(text).not.toContain("CAC-PAG-01");
  });

  it("flags a page root that is not s-page on a customer account page, and not on its entry file", async () => {
    const wrong = await client.callTool("check_design", {
      code: "render(<s-stack>{content}</s-stack>, document.body);",
      language: "tsx",
      surface: "customer-account",
      target: "customer-account.page.render",
    });
    const entry = await client.callTool("check_design", {
      code: 'import { Plans } from "./Plans";\nrender(<Plans />, document.body);',
      language: "tsx",
      surface: "customer-account",
      target: "customer-account.page.render",
    });

    expect(wrong.text).toContain("CAC-PAG-01");
    expect(entry.text).not.toContain("CAC-PAG-01");
  });
});
