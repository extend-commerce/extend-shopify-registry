import { describe, expect, it } from "vitest";

import { getRules } from "./get-rules";
import { parseChecklists } from "./rules/checklists";
import { RULE_TOPICS } from "./rules/schema";

const SAMPLE_RULE_ID_BY_TOPIC = {
  copy: "GRM-02",
  design: "DES-04",
  layout: "LAY-01",
  tables: "TAB-01",
  forms: "FRM-01",
  errors: "ERR-01",
  "empty states": "EMP-01",
  onboarding: "ONB-01",
  "pos targets": "POS-TGT-01",
  "pos components": "POS-ACT-01",
  "pos device": "POS-TCH-01",
  "extension targets": "EXT-TGT-01",
  "extension components": "EXT-CMP-01",
  "extension data": "EXT-PRF-01",
} as const;

describe("getRules", () => {
  it.each(RULE_TOPICS)("returns the %s rules with ID, check type, reason and source", (topic) => {
    const surface = topic.startsWith("pos ") ? "pos" : topic.startsWith("extension ") ? "checkout" : "admin";
    const markdown = getRules(topic, surface);
    const sampleId = SAMPLE_RULE_ID_BY_TOPIC[topic];
    const sampleRule = markdown.slice(markdown.indexOf(`## ${sampleId}`)).split("\n## ")[0];

    expect(markdown).toContain(`## ${sampleId}`);
    expect(sampleRule).toMatch(/- Check: (lint|review|measure)/);
    expect(sampleRule).toMatch(/- Reason: .+/);
    expect(sampleRule).toMatch(/- Source: \[.+\]\(https:\/\/.+\)/);
  });

  it("returns only the rules of the topic that was asked for", () => {
    expect(getRules("forms")).not.toContain("## GRM-02");
  });

  it("lists the banned words with the copy rules", () => {
    const markdown = getRules("copy");

    expect(markdown).toContain("## Banned words");
    expect(markdown).toContain("- seamlessly:");
  });

  it("returns the copy and design questions for checklists", () => {
    const markdown = getRules("checklists");

    expect(markdown).toContain("## Copy checklist");
    expect(markdown).toContain("12. Does it still read right with long names, and with zero, one and many items?");
    expect(markdown).toContain("## Design checklist");
    expect(markdown).toContain("10. Do our custom pieces look like they belong next to Shopify's components?");
  });

  it("answers for admin when asked for admin", () => {
    expect(getRules("forms", "admin")).toBe(getRules("forms"));
    expect(getRules("checklists", "admin")).toBe(getRules("checklists"));
  });

  it("says there are no POS rules in a topic without any, and names the topics that have some", () => {
    expect(getRules("layout", "pos")).toBe(
      'There are no pos rules for the topic "layout". Topics with pos rules: copy, design, forms, errors, empty states, pos targets, pos components, pos device, checklists.\n',
    );
  });

  it("returns the 43 POS targets rules for POS, and no admin rule", () => {
    const markdown = getRules("pos targets", "pos");

    expect(markdown.match(/^## POS-/gm)).toHaveLength(43);
    expect(markdown).not.toContain("## GRM-02");
  });

  it("says there are no admin rules in a POS topic, and names the topics that have some", () => {
    const markdown = getRules("pos targets");

    expect(markdown).toContain('There are no admin rules for the topic "pos targets". Topics with admin rules: copy, design, ');
    expect(markdown).not.toContain("pos targets,");
  });

  describe("copy rules for POS", () => {
    const markdown = getRules("copy", "pos");

    it("returns the eight POS copy rules", () => {
      for (const id of ["01", "02", "04", "05", "06", "07", "08", "11"]) expect(markdown).toContain(`## POS-CPY-${id}`);
      expect(markdown.match(/^## POS-CPY-/gm)).toHaveLength(8);
    });

    it("returns the shared admin copy rules and the banned word list", () => {
      expect(markdown).toContain("## GRM-02");
      expect(markdown).toContain("## Banned words");
      expect(markdown).toContain("- seamlessly:");
    });

    it("leaves out the admin only copy rules", () => {
      for (const id of ["VOI-01", "CON-08", "CON-09", "CON-10", "GRM-28", "WRD-08", "WRD-12", "WRD-20"]) {
        expect(markdown).not.toContain(`## ${id}\n`);
      }
    });

    it("never prints the Surfaces line", () => {
      expect(markdown).not.toContain("Surfaces");
    });

    it("keeps the POS rules out of the admin copy rules", () => {
      expect(getRules("copy", "admin")).not.toContain("POS-CPY");
    });
  });

  it("returns the 25 POS device rules for POS, and no admin rule", () => {
    const markdown = getRules("pos device", "pos");

    expect(markdown.match(/^## POS-/gm)).toHaveLength(25);
    expect(markdown).not.toContain("## GRM-02");
  });

  describe("feedback rules for POS", () => {
    it("returns the 19 POS errors rules and none of the admin errors rules", () => {
      const markdown = getRules("errors", "pos");

      expect(markdown.match(/^## POS-FDB-/gm)).toHaveLength(19);
      expect(markdown).not.toMatch(/^## ERR-/m);
    });

    it("returns the four POS empty state rules and none of the admin ones", () => {
      const markdown = getRules("empty states", "pos");

      expect(markdown.match(/^## POS-FDB-/gm)).toHaveLength(4);
      expect(markdown).not.toMatch(/^## EMP-/m);
    });

    it("keeps the POS rules out of the admin answers", () => {
      expect(getRules("errors", "admin")).not.toContain("POS-");
      expect(getRules("empty states", "admin")).not.toContain("POS-");
    });

    it("allows a toast for a small error staff need not act on, and sends the rest to a banner or modal", () => {
      const rule = getRules("errors", "pos").split("## POS-FDB-06")[1].split("\n## ")[0];

      expect(rule).toContain("- Check: review");
      expect(rule).toContain("A toast is fine for a small error that staff do not need to act on.");
      expect(rule).toContain("An error staff must act on goes in a banner or a modal.");
    });
  });

  describe("checklists for POS", () => {
    const markdown = getRules("checklists", "pos");

    it("returns the 12 copy and 10 design questions", () => {
      const { copy, design } = parseChecklists(markdown);

      expect(copy).toHaveLength(12);
      expect(copy.at(-1)).toBe("Does it still read right with long names, and with zero, one and many items?");
      expect(design).toHaveLength(10);
      expect(design.at(-1)).toBe("Has it been looked at on a device with the POS app?");
    });

    it("keeps the admin questions out", () => {
      expect(markdown).not.toContain("animation");
    });
  });
});
