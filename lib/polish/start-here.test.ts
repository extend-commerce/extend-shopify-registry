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

  it("says there is no POS workflow yet, and never answers with an empty page", () => {
    const text = renderStartHere("pos");

    expect(text).toContain("No workflow for the pos surface yet.");
    expect(text).not.toContain("## Workflow");
  });

  it("answers for admin when asked for admin", () => {
    expect(renderStartHere("admin")).toBe(renderStartHere());
  });
});
