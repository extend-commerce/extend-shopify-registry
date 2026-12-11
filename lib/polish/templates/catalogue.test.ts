import { describe, expect, it } from "vitest";

import {
  buildAgentPrompt,
  buildInstallCommand,
  describeUnknownTemplate,
  findTemplate,
  groupTemplatesBySurface,
  listTemplates,
  SURFACE_LABELS,
  type TemplateEntry,
} from "./catalogue";

function makeEntry(name: string): TemplateEntry {
  return {
    name,
    title: name,
    surface: "admin",
    whenToUse: "When testing.",
    notes: [],
    sampleCopy: [],
    ruleIds: [],
    keptExceptions: [],
    registryDependencies: [],
    galleryPath: `/gallery/${name}`,
    codeSource: name,
    optionalParts: [],
  };
}

const entries = [makeEntry("list-page"), makeEntry("detail-page")];

describe("findTemplate", () => {
  it("finds a template by its name", () => {
    expect(findTemplate(entries, "detail-page")?.name).toBe("detail-page");
  });

  it("returns undefined for a name nobody registered", () => {
    expect(findTemplate(entries, "checkout")).toBeUndefined();
  });
});

describe("listTemplates", () => {
  it("lists every template when no surface is given", () => {
    expect(listTemplates(entries).map((entry) => entry.name)).toEqual(["list-page", "detail-page"]);
  });

  it("lists the templates of the surface asked for", () => {
    expect(listTemplates(entries, "admin")).toHaveLength(2);
  });

  it("lists nothing for a surface with no templates", () => {
    expect(listTemplates(entries, "pos")).toEqual([]);
  });
});

describe("groupTemplatesBySurface", () => {
  const posEntry: TemplateEntry = { ...makeEntry("pos-smart-grid-tile"), surface: "pos" };

  it("puts the admin templates first and the POS templates after them, whatever the order they were given in", () => {
    const groups = groupTemplatesBySurface([posEntry, ...entries]);

    expect(groups.map((group) => [group.heading, group.entries.map((entry) => entry.name)])).toEqual([
      ["Admin", ["list-page", "detail-page"]],
      ["POS", ["pos-smart-grid-tile"]],
    ]);
  });

  it("leaves out a surface that has no templates", () => {
    expect(groupTemplatesBySurface(entries).map((group) => group.heading)).toEqual(["Admin"]);
  });
});

describe("describeUnknownTemplate", () => {
  it("names the template that was asked for and the ones that exist", () => {
    const message = describeUnknownTemplate(entries, "checkout");

    expect(message).toContain('"checkout"');
    expect(message).toContain("list-page, detail-page");
  });
});

describe("buildAgentPrompt", () => {
  it("tells an agent building for POS to call start_here with surface pos", () => {
    const prompt = buildAgentPrompt({ ...entries[0], name: "pos-smart-grid-tile", surface: "pos" });

    expect(prompt).not.toContain("\n");
    expect(prompt).toBe(
      'Build this extension from Polish\'s pos-smart-grid-tile template: call get_template with name "pos-smart-grid-tile" on the Polish MCP, then call start_here with surface "pos" and follow it.',
    );
  });

  it("is one line that names the template and tells the agent to call get_template", () => {
    const prompt = buildAgentPrompt(entries[0]);

    expect(prompt).not.toContain("\n");
    expect(prompt).toContain("list-page");
    expect(prompt).toContain('get_template with name "list-page"');
  });
});

describe("buildInstallCommand", () => {
  it("installs from the extend-shopify registry", () => {
    expect(buildInstallCommand("list-page")).toBe("npx shadcn@latest add @extend-shopify/list-page");
  });
});

describe("SURFACE_LABELS", () => {
  it("prints admin templates with the label they always had", () => {
    expect(SURFACE_LABELS.admin).toBe("admin app page");
  });
});
