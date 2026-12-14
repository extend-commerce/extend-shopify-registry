import { describe, expect, it } from "vitest";

import { checkDesignText } from "./check-design-text";

const ADMIN_CODE = '<div style={{ transition: "all 150ms ease-out" }} />';
const TILE_TARGET = "pos.home.tile.render";

describe("checkDesignText", () => {
  it("reports the flags for admin, with or without the surface", () => {
    expect(checkDesignText({ code: ADMIN_CODE, language: "tsx", surface: "admin" })).toBe(
      checkDesignText({ code: ADMIN_CODE, language: "tsx" }),
    );
    expect(checkDesignText({ code: ADMIN_CODE, language: "tsx" })).toContain("DES-04");
  });

  it("ignores a target for admin", () => {
    expect(checkDesignText({ code: ADMIN_CODE, language: "tsx", target: TILE_TARGET })).toBe(
      checkDesignText({ code: ADMIN_CODE, language: "tsx" }),
    );
  });

  it("runs no admin CSS check on POS code", () => {
    const text = checkDesignText({ code: ADMIN_CODE, language: "tsx", surface: "pos", target: TILE_TARGET });

    expect(text).not.toContain("DES-");
  });

  it("says the POS code is clean, with the POS checklist reminder", () => {
    const text = checkDesignText({ code: '<s-tile heading={shopify.i18n.translate("apply")} />', surface: "pos", target: TILE_TARGET });

    expect(text).toBe(
      'No design rule flags found.\n\nThis check covers the lint rules only. Still answer the POS design checklist (get_rules with topic "checklists" and surface "pos") and run the Shopify Dev MCP\'s validate.\n',
    );
  });

  it("lists each POS flag with its rule ID, line and column", () => {
    const code = "<>\n  <s-tile />\n  <s-tile />\n</>";

    const text = checkDesignText({ code, surface: "pos", target: TILE_TARGET });

    expect(text).toContain("1 design rule flag.");
    expect(text).toContain("1. POS-TGT-02 at line 3, column 3:");
    expect(text).toContain("Found: <s-tile>");
  });

  it("names the skipped checks when no target is given, and still runs the checks that need none", () => {
    const text = checkDesignText({ code: 'import { render } from "react";', surface: "pos" });

    expect(text).toContain("POS-TGT-12");
    expect(text).toContain(
      "No target given, so the allowed components, one tile, one menu item button and target-only API checks were skipped. Pass target, for example pos.home.tile.render.",
    );
    expect(text).toContain("Skipped: POS-TGT-01, POS-TGT-02, POS-TGT-03, POS-TGT-08, POS-MOD-16.");
  });

  it("says a target it does not know, lists the known ones, and skips the same checks", () => {
    const text = checkDesignText({ code: "<s-spinner />", surface: "pos", target: "pos.nothing.render" });

    expect(text).toContain('The target "pos.nothing.render" is not one Polish knows');
    expect(text).toContain("pos.home.tile.render");
    expect(text).not.toContain("POS-TGT-01 at");
  });

  it("does not say anything is skipped when the target is known", () => {
    expect(checkDesignText({ code: "<s-tile />", surface: "pos", target: TILE_TARGET })).not.toContain("skipped");
  });

  it("says checkout has no design checks yet and names the Dev MCP validate api", () => {
    const text = checkDesignText({ code: ADMIN_CODE, language: "tsx", surface: "checkout", target: "purchase.checkout.block.render" });

    expect(text).toBe(
      'Polish has no design checks for checkout yet. Validate each file with the Shopify Dev MCP\'s `validate` (`api: "polaris-checkout-extensions"`, the file\'s `extensionTarget`).\n',
    );
    expect(text).not.toContain("DES-");
  });

  it("says customer account has no design checks yet and does not run the admin checks", () => {
    const text = checkDesignText({ code: ADMIN_CODE, surface: "customer-account" });

    expect(text).toContain("no design checks for customer account yet");
    expect(text).toContain('`api: "polaris-customer-account-extensions"`');
    expect(text).not.toContain("DES-");
  });
});
