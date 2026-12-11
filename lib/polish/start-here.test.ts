import { describe, expect, it } from "vitest";

import { renderStartHere } from "./start-here";

describe("renderStartHere", () => {
  it("lists the five workflow steps in order", () => {
    const text = renderStartHere();
    const positions = ["list_templates", "Build the page", "check_copy", "checklists", "Fix every flag"].map(
      (step) => text.indexOf(step),
    );

    expect(positions.every((position) => position !== -1)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("gives the component order: Shopify, then registry, then Tailwind on tokens", () => {
    const text = renderStartHere();

    expect(text).toMatch(/1\. A Shopify `s-\*` component/);
    expect(text).toMatch(/2\. A registry component/);
    expect(text).toMatch(/3\. Tailwind only for layout.*`--es-\*` tokens/);
  });

  it("says which of the three MCPs does what", () => {
    const text = renderStartHere();

    expect(text).toContain("Shopify Dev MCP checks your code");
    expect(text).toContain("shadcn MCP installs registry components");
    expect(text).toContain("Polish (this MCP) gives templates, rules and taste");
  });

  it("says that every flag is fixed or justified in the pull request", () => {
    expect(renderStartHere()).toContain("Every flag must be fixed or justified in the pull request");
  });

  describe("for POS", () => {
    const text = renderStartHere("pos");

    it("lists the nine workflow steps in order", () => {
      const lines = text.split("\n").filter((line) => /^\d+\. /.test(line));
      const workflowLines = lines.slice(0, 9);

      expect(workflowLines.map((line) => Number.parseInt(line, 10))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect(workflowLines[0]).toContain("shopify app generate extension");
      expect(workflowLines[1]).toContain('list_templates with surface "pos"');
      expect(workflowLines[2]).toContain("learn_shopify_api");
      expect(workflowLines[4]).toContain("validate");
      expect(workflowLines[5]).toContain("check_copy");
      expect(workflowLines[6]).toContain('topic "checklists" and surface "pos"');
      expect(workflowLines[8]).toContain("shopify app dev");
    });

    it("tells the agent how to call the Dev MCP tools, with the exact target and version", () => {
      expect(text).toContain('`learn_shopify_api` with `api: "pos-ui"` and `version: "2026-10"`');
      expect(text).toContain("returns a `conversationId`");
      expect(text).toContain(
        '`conversationId` from step 3, `api: "pos-ui"`, `version: "2026-10"`, the file\'s exact `extensionTarget`, and the code as `code: [{ content, language: "tsx" }]`',
      );
    });

    it("gives the POS component order, with no registry components, Tailwind or CSS", () => {
      expect(text).toMatch(/1\. The `s-\*` POS component that the target allows/);
      expect(text).toMatch(/2\. No registry components, no Tailwind, no CSS, no HTML elements/);
      expect(text).not.toContain("--es-*");
    });

    it("says the shadcn MCP is optional and that the Dev MCP sends inputs to Shopify, with the opt-out", () => {
      expect(text).toContain("shadcn MCP is optional for POS");
      expect(text).toContain("send tool inputs and results to Shopify");
      expect(text).toContain("OPT_OUT_INSTRUMENTATION=true");
    });

    it("names the POS topics of get_rules", () => {
      expect(text).toContain("pos targets, pos components or pos device");
    });

    it("never says there is no workflow", () => {
      expect(text).not.toContain("No workflow");
    });
  });

  it("answers for admin when asked for admin", () => {
    expect(renderStartHere("admin")).toBe(renderStartHere());
  });
});
