import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { POS_CART_LINE_ACTION_TEMPLATE } from "@/lib/polish/templates/pos-cart-line-action-template";
import { POS_ORDER_ITEMS_ACTION_TEMPLATE } from "@/lib/polish/templates/pos-order-items-action-template";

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

describe("the POS action menu item, called the way an agent calls it", () => {
  async function getActionTemplate(): Promise<string> {
    const { text, isError } = await client.callTool("get_template", { name: "pos-action-menu-item" });
    expect(isError).toBe(false);
    return text;
  }

  it("is listed for POS with its menu item and modal targets", async () => {
    const { text } = await client.callTool("list_templates", { surface: "pos" });

    expect(text).toContain("pos-action-menu-item");
    expect(text).toContain("pos.customer-details.action.menu-item.render, pos.customer-details.action.render");
  });

  it("returns both code files, the locale file, the config snippet and the validate call for each target", async () => {
    const text = await getActionTemplate();

    expect(text).toContain("\nSurface: pos\n");
    expect(text).toContain("~/extensions/pos-action-menu-item/src/MenuItem.tsx");
    expect(text).toContain("~/extensions/pos-action-menu-item/src/ActionModal.tsx");
    expect(text).toContain("~/extensions/pos-action-menu-item/locales/en.default.json");
    expect(text).toContain('target = "pos.customer-details.action.render"');
    expect(text).toContain('extensionTarget: "pos.customer-details.action.menu-item.render"');
    expect(text).toContain("shopify:admin/api/graphql.json");
  });

  it("carries the per-screen table in its notes, one line for each screen", async () => {
    const text = await getActionTemplate();

    expect(text).toContain("- Order details: menu item pos.order-details.action.menu-item.render, modal pos.order-details.action.render.");
    expect(text).toContain("- Post-purchase: menu item pos.purchase.post.action.menu-item.render, modal pos.purchase.post.action.render.");
    expect(text).toContain("- Register details: menu item pos.register-details.action.menu-item.render, modal pos.register-details.action.render.");
  });

  it("passes check_design for POS on the code it returns, for each target", async () => {
    const text = await getActionTemplate();
    const targets = [
      ["MenuItem.tsx", "pos.customer-details.action.menu-item.render"],
      ["ActionModal.tsx", "pos.customer-details.action.render"],
    ] as const;

    for (const [fileName, target] of targets) {
      const code = extractCodeBlock(text, fileName);
      const answer = await client.callTool("check_design", { code, language: "tsx", surface: "pos", target });

      expect(answer.isError).toBe(false);
      expect(answer.text).toContain("No design rule flags found.");
    }
  });
});

/** The fenced code of one file in a get_template answer: the block that follows the file's `####` heading. */
function extractCodeBlock(templateText: string, fileName: string): string {
  const afterHeading = templateText.split(`#### \`~/extensions/pos-action-menu-item/src/${fileName}\``)[1];
  const block = /```tsx\n([\s\S]*?)\n```/.exec(afterHeading ?? "");
  if (!block?.[1]) throw new Error(`No code block for ${fileName} in the template answer`);
  return block[1];
}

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

describe("get_template for the POS form modal, called the way an agent calls it", () => {
  async function getFormModal(): Promise<string> {
    const { text, isError } = await client.callTool("get_template", { name: "pos-form-modal" });
    expect(isError).toBe(false);
    return text;
  }

  it("lists the form modal for POS with its target", async () => {
    const { text } = await client.callTool("list_templates", { surface: "pos" });

    expect(text).toContain("pos-form-modal");
    expect(text).toContain("- Targets: pos.home.modal.render");
  });

  it("returns the modal file, the locale file and the config snippet, with the Direct API call in the code", async () => {
    const text = await getFormModal();

    expect(text).toContain("~/extensions/pos-form-modal/src/FormModal.tsx");
    expect(text).toContain("~/extensions/pos-form-modal/locales/en.default.json");
    expect(text).toContain('target = "pos.home.modal.render"');
    expect(text).toContain("shopify:admin/api/graphql.json");
    expect(text).toContain("metafieldsSet");
  });

  it("passes check_design for POS on the code it returns, for the modal target", async () => {
    const text = await getFormModal();
    const afterHeading = text.split("#### `~/extensions/pos-form-modal/src/FormModal.tsx`")[1];
    const code = /```tsx\n([\s\S]*?)\n```/.exec(afterHeading ?? "")?.[1];
    if (!code) throw new Error("No code block for FormModal.tsx in the template answer");

    const answer = await client.callTool("check_design", { code, language: "tsx", surface: "pos", target: "pos.home.modal.render" });

    expect(answer.isError).toBe(false);
    expect(answer.text).toContain("No design rule flags found.");
  });
});

describe("get_template for the POS list with search, called the way an agent calls it", () => {
  async function getListSelect(): Promise<string> {
    const { text, isError } = await client.callTool("get_template", { name: "pos-list-select" });
    expect(isError).toBe(false);
    return text;
  }

  it("lists the template for POS with its target", async () => {
    const { text } = await client.callTool("list_templates", { surface: "pos" });

    expect(text).toContain("pos-list-select");
    expect(text).toContain("pos.home.modal.render");
  });

  it("returns the modal file, the locale file, the scope and the Direct API call in the code", async () => {
    const text = await getListSelect();

    expect(text).toContain("~/extensions/pos-list-select/src/ListModal.tsx");
    expect(text).toContain("~/extensions/pos-list-select/locales/en.default.json");
    expect(text).toContain("read_products");
    expect(text).toContain("shopify:admin/api/graphql.json");
  });

  it("passes check_design for POS on the modal code it returns", async () => {
    const text = await getListSelect();
    const block = /#### `~\/extensions\/pos-list-select\/src\/ListModal\.tsx`[\s\S]*?```tsx\n([\s\S]*?)\n```/.exec(text);
    if (!block?.[1]) throw new Error("No code block for ListModal.tsx in the template answer");

    const answer = await client.callTool("check_design", { code: block[1], language: "tsx", surface: "pos", target: "pos.home.modal.render" });

    expect(answer.isError).toBe(false);
    expect(answer.text).toContain("No design rule flags found.");
  });
});

describe("the POS cart line discount, called the way an agent calls it", () => {
  it("is listed for POS with its menu item and modal targets", async () => {
    const { text } = await client.callTool("list_templates", { surface: "pos" });

    expect(text).toContain("pos-cart-line-action");
    expect(text).toContain("pos.cart.line-item-details.action.menu-item.render, pos.cart.line-item-details.action.render");
  });

  it("passes check_design for the modal it returns", async () => {
    const { text } = await client.callTool("get_template", { name: "pos-cart-line-action" });
    const block = /#### `~\/extensions\/pos-cart-line-action\/src\/ActionModal\.tsx`[\s\S]*?```tsx\n([\s\S]*?)\n```/.exec(text);
    if (!block?.[1]) throw new Error("No code block for ActionModal.tsx");

    const design = await client.callTool("check_design", { code: block[1], language: "tsx", surface: "pos", target: "pos.cart.line-item-details.action.render" });

    expect(design.isError).toBe(false);
    expect(design.text).toContain("No design rule flags found.");
  });

  it("passes check_copy on every string it ships", async () => {
    const { text, isError } = await client.callTool("check_copy", { strings: POS_CART_LINE_ACTION_TEMPLATE.sampleCopy, surface: "pos" });

    expect(isError).toBe(false);
    expect(text).toContain(`No problems found in ${POS_CART_LINE_ACTION_TEMPLATE.sampleCopy.length} strings.`);
  });
});

describe("the POS order items action, called the way an agent calls it", () => {
  it("is listed for POS with its order details targets", async () => {
    const { text } = await client.callTool("list_templates", { surface: "pos" });

    expect(text).toContain("pos-order-items-action");
    expect(text).toContain("pos.order-details.action.menu-item.render, pos.order-details.action.render");
  });

  it("passes check_design for the modal it returns", async () => {
    const { text } = await client.callTool("get_template", { name: "pos-order-items-action" });
    const block = /#### `~\/extensions\/pos-order-items-action\/src\/ActionModal\.tsx`[\s\S]*?```tsx\n([\s\S]*?)\n```/.exec(text);
    if (!block?.[1]) throw new Error("No code block for ActionModal.tsx");

    const design = await client.callTool("check_design", { code: block[1], language: "tsx", surface: "pos", target: "pos.order-details.action.render" });

    expect(design.isError).toBe(false);
    expect(design.text).toContain("No design rule flags found.");
  });

  it("passes check_copy on every string it ships", async () => {
    const { text, isError } = await client.callTool("check_copy", { strings: POS_ORDER_ITEMS_ACTION_TEMPLATE.sampleCopy, surface: "pos" });

    expect(isError).toBe(false);
    expect(text).toContain(`No problems found in ${POS_ORDER_ITEMS_ACTION_TEMPLATE.sampleCopy.length} strings.`);
  });
});
