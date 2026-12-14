import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { readBuiltRulesMarkdown } from "../built-registry";
import { parseRulesMarkdown } from "../rules/parse-rules";
import { RULE_TOPICS } from "../rules/schema";
import { checkPosDesign } from "./check-pos-design";
import { POS_CHECKS } from "./pos-checks";

const RULES_PATH = fileURLToPath(
  new URL("../../../registry/extend-shopify/polish/rules/pos-targets.md", import.meta.url),
);

type Place = { ruleId: string; line: number; column: number };

function allFlagsFor(code: string, target?: string): Place[] {
  return checkPosDesign({ code, target }).flags.map(({ ruleId, line, column }) => ({ ruleId, line, column }));
}

// The examples below are short, so they break rules of other topics, such as text in the code or a
// spinner with no label. Those rules have their own tests. This file looks at the POS targets rules.
function flagsFor(code: string, target?: string): Place[] {
  return allFlagsFor(code, target).filter((flag) => /^POS-(?:TGT|TIL|NAV|MOD)-/.test(flag.ruleId));
}

function ruleIdsFor(code: string, target?: string): string[] {
  return flagsFor(code, target).map((flag) => flag.ruleId);
}

const TILE = "pos.home.tile.render";
const MENU_ITEM = "pos.customer-details.action.menu-item.render";
const BLOCK = "pos.customer-details.block.render";
const MODAL = "pos.home.modal.render";
const DATA = "pos.app.ready.data";

describe("the POS checks", () => {
  const { rules } = parseRulesMarkdown(readFileSync(RULES_PATH, "utf8"), "pos targets");

  it("point at POS rules that exist, are marked lint, and list the pos surface", () => {
    const allRules = RULE_TOPICS.flatMap((topic) => parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic).rules);
    for (const check of POS_CHECKS) {
      const rule = allRules.find((candidate) => candidate.id === check.ruleId);
      expect(rule, check.ruleId).toBeDefined();
      expect(rule?.check, check.ruleId).toBe("lint");
      expect(rule?.surfaces, check.ruleId).toContain("pos");
    }
  });

  it("cover every lint rule of the POS targets rules, so a new lint rule cannot go unchecked", () => {
    const checkedRuleIds = new Set(POS_CHECKS.map((check) => check.ruleId));
    const uncheckedRuleIds = rules.filter((rule) => rule.check === "lint").map((rule) => rule.id).filter((id) => !checkedRuleIds.has(id));

    expect(uncheckedRuleIds).toEqual([]);
  });

  it("write the rules of the lint checks the spec leaves as review as review", () => {
    for (const ruleId of ["POS-TGT-06", "POS-MOD-06", "POS-NAV-02"]) {
      expect(rules.find((rule) => rule.id === ruleId)?.check, ruleId).toBe("review");
    }
  });

  it("have 43 rules, with no repeated ID", () => {
    expect(rules).toHaveLength(43);
    expect(new Set(rules.map((rule) => rule.id)).size).toBe(43);
  });
});

describe("POS-TGT-01: components the target allows", () => {
  const BLOCK_WITH_14 = [
    "<s-pos-block>",
    "<s-badge /><s-box /><s-button /><s-date-picker /><s-date-spinner /><s-heading /><s-icon />",
    "<s-image /><s-modal heading=\"a\" /><s-section /><s-stack /><s-text /><s-time-picker />",
    "</s-pos-block>",
  ].join("\n");

  it("passes the 14 components of a block target", () => {
    expect(ruleIdsFor(BLOCK_WITH_14, BLOCK)).toEqual([]);
  });

  it("flags a 15th component in a block target at its line and column", () => {
    const code = BLOCK_WITH_14.replace("</s-pos-block>", "  <s-spinner />\n</s-pos-block>");

    expect(flagsFor(code, BLOCK)).toEqual([{ ruleId: "POS-TGT-01", line: 4, column: 3 }]);
  });

  it("flags a component inside an expression", () => {
    expect(ruleIdsFor("<s-pos-block>{isLoading && <s-spinner />}</s-pos-block>", BLOCK)).toEqual(["POS-TGT-01"]);
  });

  it("flags a tag that is not a POS component, and tells the name is wrong", () => {
    const { flags } = checkPosDesign({ code: "<s-tile-grid />", target: TILE });

    expect(flags.map((flag) => flag.ruleId)).toEqual(["POS-TGT-01"]);
    expect(flags[0].message).toContain("not one of the 40 POS components");
  });

  it("flags an s-tile on a modal target and an s-text on a tile target", () => {
    expect(ruleIdsFor("<s-page><s-tile /></s-page>", MODAL)).toEqual(["POS-TGT-01"]);
    expect(ruleIdsFor("<s-tile><s-text>a</s-text></s-tile>", TILE)).toEqual(["POS-TGT-01"]);
  });

  it("allows a menu item to hold one s-button and nothing else", () => {
    expect(ruleIdsFor("<s-button>Open</s-button>", MENU_ITEM)).toEqual([]);
    expect(ruleIdsFor("<s-clickable>Open</s-clickable>", MENU_ITEM)).toEqual(["POS-TGT-01"]);
  });

  it("flags every s-* component on the background target", () => {
    expect(ruleIdsFor("<s-text>a</s-text>", DATA)).toEqual(["POS-TGT-01"]);
  });

  it("passes a modal page with the components of a form", () => {
    const code = '<s-page heading="a"><s-scroll-box><s-text-field label="a" /><s-switch label="b" /></s-scroll-box></s-page>';

    expect(ruleIdsFor(code, MODAL)).toEqual([]);
  });

  it("does not look at tags that are not s-* tags", () => {
    expect(ruleIdsFor("<Extension />", TILE)).toEqual([]);
  });

  it("does not run without a target", () => {
    expect(ruleIdsFor("<s-spinner />")).toEqual([]);
  });
});

describe("POS-TGT-02: one tile", () => {
  it("flags the second tile next to the first, at its line and column", () => {
    expect(flagsFor('<>\n  <s-tile heading="a" />\n  <s-tile heading="b" />\n</>', TILE)).toEqual([
      { ruleId: "POS-TGT-02", line: 3, column: 3 },
    ]);
  });

  it("passes one tile, and two tiles that are alternatives", () => {
    expect(ruleIdsFor('<s-tile heading="a" />', TILE)).toEqual([]);
    expect(ruleIdsFor('<>{isReady ? <s-tile heading="a" /> : <s-tile heading="b" disabled />}</>', TILE)).toEqual([]);
    expect(ruleIdsFor('if (a) return <s-tile heading="a" />;\nreturn <s-tile heading="b" />;', TILE)).toEqual([]);
  });

  it("does not run on another kind of target", () => {
    expect(ruleIdsFor("<s-page><s-tile /><s-tile /></s-page>", MODAL)).not.toContain("POS-TGT-02");
  });
});

describe("POS-TGT-03: one menu item button", () => {
  it("flags the second button next to the first", () => {
    expect(flagsFor("<>\n<s-button>A</s-button>\n<s-button>B</s-button>\n</>", MENU_ITEM)).toEqual([
      { ruleId: "POS-TGT-03", line: 3, column: 1 },
    ]);
  });

  it("passes one button, and buttons on a modal target", () => {
    expect(ruleIdsFor("<s-button>A</s-button>", MENU_ITEM)).toEqual([]);
    expect(ruleIdsFor("<s-page><s-button>A</s-button><s-button>B</s-button></s-page>", MODAL)).toEqual([]);
  });
});

describe("POS-TGT-08: navigation and scanner only in a modal action target", () => {
  it.each([
    ["shopify.navigation.navigate('screen')", "navigation"],
    ["shopify.scanner.subscribe(() => {})", "scanner"],
    ["shopify?.navigation.pop()", "navigation"],
    ["const { navigation } = shopify;", "navigation"],
    ["navigation.navigate('screen');", "navigation"],
    ["const entry = navigation.currentEntry;", "navigation"],
    ["window.navigation.back();", "navigation"],
  ])("flags %s on a block target", (code, apiName) => {
    const { flags } = checkPosDesign({ code, target: BLOCK });

    expect(flags.map((flag) => flag.ruleId)).toEqual(["POS-TGT-08"]);
    expect(flags[0].message).toContain(apiName);
  });

  it("flags the use at its line and column", () => {
    expect(flagsFor("const a = 1;\n  shopify.navigation.pop();", TILE)).toEqual([{ ruleId: "POS-TGT-08", line: 2, column: 3 }]);
  });

  it("passes the same code on a modal target", () => {
    expect(ruleIdsFor("shopify.navigation.navigate('screen'); shopify.scanner.subscribe(() => {});", MODAL)).toEqual([]);
  });

  it.each([
    ["an import", 'import { navigation } from "./routes";\nnavigation.navigate("a");'],
    ["a default import", 'import navigation from "./routes";\nnavigation.navigate("a");'],
    ["a constant", "const navigation = createRouter();\nnavigation.back();"],
    ["a parameter", "function goBack(navigation) { navigation.back(); }"],
    ["a typed parameter", "const goBack = (navigation: Router) => navigation.back();"],
    ["an arrow function's only parameter", "const goBack = navigation => navigation.back();"],
    ["a destructured value", "const { navigation } = props;\nnavigation.back();"],
    ["a renamed destructured value", "const { router: navigation } = props;\nnavigation.back();"],
    ["a property", "props.navigation.navigate('a');"],
  ])("passes %s that has the name navigation", (_kind, code) => {
    expect(ruleIdsFor(code, TILE)).toEqual([]);
  });

  it("still flags window.navigation in a file that has its own navigation value", () => {
    expect(ruleIdsFor("function goBack(navigation) { navigation.back(); }\nwindow.navigation.back();", TILE)).toEqual(["POS-TGT-08"]);
  });

  it("still flags the global when the word is also in the text on the screen", () => {
    expect(ruleIdsFor("const label = <s-text>Open navigation</s-text>;\nnavigation.back();", BLOCK)).toEqual(["POS-TGT-08"]);
  });

  it("does not read a comment or a string", () => {
    expect(ruleIdsFor('// shopify.navigation.pop()\nconst a = "shopify.scanner";', TILE)).toEqual([]);
  });
});

// Written in pieces, so this file holds no string that looks like a real token to a secret scanner.
function fakeToken(prefix: "shpat" | "shpss" | "shpca" | "sk_live"): string {
  return `${prefix}_${"0123456789abcdef".repeat(2)}`;
}

describe("POS-TGT-11: secrets in code", () => {
  const SECRET_ASSIGNMENTS = [
    'const apiKey = "abcdef0123456789abcdef";',
    'const clientSecret = "abcdef0123456789abcdef";',
    'const config = { token: "abcdef0123456789abcdef" };',
    "const headers = { Authorization: 'Bearer abcdef0123456789abcdef0123' };",
  ];

  it.each([
    ["an Admin API token", `const t = "${fakeToken("shpat")}";`],
    ["an app secret", `const t = "${fakeToken("shpss")}";`],
    ["a custom app token", `const t = "${fakeToken("shpca")}";`],
    ["a live Stripe key", `const t = "${fakeToken("sk_live")}";`],
    ...SECRET_ASSIGNMENTS.map((code): [string, string] => [code, code]),
  ])("flags %s", (_name, code) => {
    expect(ruleIdsFor(code)).toEqual(["POS-TGT-11"]);
  });

  it("flags a token at its line and column", () => {
    expect(flagsFor(`const a = 1;\nconst key = "${fakeToken("shpat")}";`)).toEqual([
      { ruleId: "POS-TGT-11", line: 2, column: 14 },
    ]);
  });

  it("does not print the whole secret in the flag", () => {
    const { flags } = checkPosDesign({ code: `const t = "${fakeToken("shpat")}";` });

    expect(flags[0].found).toBe("shpat_01...");
  });

  it("passes a short value, a name that is not a secret, a header built from a variable and an i18n key", () => {
    expect(
      ruleIdsFor(
        [
          'const token = "abc";',
          'const heading = "pos.loyalty.title.long.key";',
          "const headers = { Authorization: `Bearer ${sessionToken}` };",
          'shopify.i18n.translate("loyalty.apply.discount.button");',
        ].join("\n"),
      ),
    ).toEqual([]);
  });
});

describe("POS-TGT-12: the old React style", () => {
  it.each([
    'import { reactExtension, Tile } from "@shopify/ui-extensions-react/point-of-sale";',
    'import { Tile } from "@shopify/ui-extensions/point-of-sale";',
    'import React from "react";',
    'import { useState } from "react";',
    'import { createRoot } from "react-dom/client";',
    'import type { ReactNode } from "react";',
    'import {\n  useState,\n  useEffect,\n} from "react";',
    'const module = await import("react");',
  ])("flags %s", (code) => {
    expect(ruleIdsFor(code)).toContain("POS-TGT-12");
  });

  it("flags the module at its line and column", () => {
    expect(flagsFor('import "a";\nimport { x } from "react";')).toEqual([{ ruleId: "POS-TGT-12", line: 2, column: 20 }]);
  });

  it("flags a reactExtension call and an onPress attribute", () => {
    expect(flagsFor("export default reactExtension(TARGET, () => <Tile />);")).toEqual([
      { ruleId: "POS-TGT-12", line: 1, column: 16 },
    ]);
    expect(flagsFor("const a = <s-button onPress={go}>Go</s-button>;")).toEqual([{ ruleId: "POS-TGT-12", line: 1, column: 21 }]);
  });

  it("passes the Preact style", () => {
    const code = [
      'import "@shopify/ui-extensions/preact";',
      'import { render } from "preact";',
      'import { useState } from "preact/hooks";',
      'import type { Foo } from "@shopify/ui-extensions/pos.home.tile.render";',
      "export default () => render(<Extension />, document.body);",
      "function Extension() { return <s-button onClick={go}>Go</s-button>; }",
    ].join("\n");

    expect(ruleIdsFor(code)).toEqual([]);
  });

  it("does not flag a module that only starts with react", () => {
    expect(ruleIdsFor('import { a } from "reactive-thing";')).toEqual([]);
  });

  it("allows posListTemplate, which only that module exports, and nothing else from it", () => {
    expect(ruleIdsFor('import { posListTemplate } from "@shopify/ui-extensions/point-of-sale";')).toEqual([]);
    expect(ruleIdsFor('import {\n  posListTemplate,\n} from "@shopify/ui-extensions/point-of-sale";')).toEqual([]);
    expect(ruleIdsFor('import { posListTemplate, Tile } from "@shopify/ui-extensions/point-of-sale";')).toContain("POS-TGT-12");
    expect(ruleIdsFor('import { Tile } from "@shopify/ui-extensions/point-of-sale";')).toContain("POS-TGT-12");
  });
});

describe("POS-TIL-06: tile events", () => {
  it("flags an event other than onClick at the attribute", () => {
    expect(flagsFor('<s-tile heading="a" onSwipe={go} />')).toEqual([{ ruleId: "POS-TIL-06", line: 1, column: 21 }]);
    expect(ruleIdsFor("<s-tile onDrag={go} />")).toEqual(["POS-TIL-06"]);
  });

  it("passes onClick, and an event on another tag", () => {
    expect(ruleIdsFor("<s-tile onClick={go} />")).toEqual([]);
    expect(ruleIdsFor("<s-button onFocus={go} />")).toEqual([]);
  });
});

describe("POS-MOD-02: a modal needs a heading", () => {
  it("flags an s-modal with no heading at its line and column", () => {
    expect(flagsFor('<s-page>\n  <s-modal id="confirm">Sure?</s-modal>\n</s-page>')).toEqual([
      { ruleId: "POS-MOD-02", line: 2, column: 3 },
    ]);
  });

  it("flags an empty heading", () => {
    expect(ruleIdsFor('<s-modal heading="" />')).toEqual(["POS-MOD-02"]);
  });

  it("passes a heading written as a string, a call or a spread", () => {
    expect(ruleIdsFor('<s-modal heading="Delete customer" />')).toEqual([]);
    expect(ruleIdsFor('<s-modal heading={shopify.i18n.translate("delete")} />')).toEqual([]);
    expect(ruleIdsFor("<s-modal {...props} />")).toEqual([]);
  });
});

describe("POS-MOD-10: one page secondary action", () => {
  it("flags the second element in the slot at its line and column", () => {
    const code = '<s-page heading="a">\n  <s-button slot="secondary-actions">Save</s-button>\n  <s-button slot="secondary-actions">Cancel</s-button>\n</s-page>';

    expect(flagsFor(code)).toEqual([{ ruleId: "POS-MOD-10", line: 3, column: 3 }]);
  });

  it("passes one element in the slot, and a second button in the body", () => {
    expect(ruleIdsFor('<s-page><s-button slot="secondary-actions">Save</s-button><s-button>Cancel</s-button></s-page>')).toEqual([]);
  });

  it("passes alternatives written in an expression", () => {
    const code = '<s-page>{ok ? <s-button slot="secondary-actions">Save</s-button> : <s-button slot="secondary-actions">Retry</s-button>}</s-page>';

    expect(ruleIdsFor(code)).toEqual([]);
  });

  it("does not look at a slot in another tag", () => {
    expect(ruleIdsFor('<s-pos-block><s-button slot="secondary-actions" /><s-button slot="secondary-actions" /></s-pos-block>')).toEqual([]);
  });
});

describe("POS-MOD-16: a modal target starts with s-page", () => {
  it("flags a modal target whose root is another component, at the root", () => {
    expect(flagsFor('function Modal() {\n  return <s-scroll-box><s-text>a</s-text></s-scroll-box>;\n}', MODAL)).toEqual([
      { ruleId: "POS-MOD-16", line: 2, column: 10 },
    ]);
  });

  it("passes a root of s-page, also inside a fragment, and a file with no s-* root to read", () => {
    expect(ruleIdsFor('return <s-page heading="a"><s-scroll-box /></s-page>;', MODAL)).toEqual([]);
    expect(ruleIdsFor('return <><s-page heading="a" /></>;', MODAL)).toEqual([]);
    expect(ruleIdsFor("render(<Modal />, document.body);", MODAL)).toEqual([]);
  });

  it("passes a file that has a page and a helper component", () => {
    const code = 'function Row() { return <s-box />; }\nfunction Modal() { return <s-page heading="a"><Row /></s-page>; }';

    expect(ruleIdsFor(code, MODAL)).toEqual([]);
  });

  it("does not run on a block target, or without a target", () => {
    expect(ruleIdsFor("return <s-pos-block />;", BLOCK)).toEqual([]);
    expect(ruleIdsFor("return <s-scroll-box />;")).toEqual([]);
  });
});

describe("POS-CPY-05: text written in the code", () => {
  it.each([
    ["JSX text", "<s-text>Loading customer</s-text>"],
    ["a heading", '<s-page heading="Edit customer" />'],
    ["a subheading", '<s-tile subheading="3 pending" />'],
    ["a label", '<s-text-field label="Name" />'],
    ["a placeholder", "<s-search-field placeholder='Search customers' />"],
    ["details", '<s-text-field details="Shown on the receipt" />'],
    ["an error", '<s-text-field error="Enter a name" />'],
    ["an accessibility label", '<s-spinner accessibilityLabel="Loading" />'],
    ["a title", '<s-embed title="Receipt" />'],
    ["a string in braces", '<s-page heading={"Edit customer"} />'],
  ])("flags %s", (_name, code) => {
    expect(allFlagsFor(code).map((flag) => flag.ruleId)).toEqual(["POS-CPY-05"]);
  });

  it("flags the text at its line and column", () => {
    expect(allFlagsFor('<s-page>\n  <s-text>Loading</s-text>\n</s-page>')).toEqual([{ ruleId: "POS-CPY-05", line: 2, column: 11 }]);
    expect(allFlagsFor('<s-page\n  heading="Edit customer"\n/>')).toEqual([{ ruleId: "POS-CPY-05", line: 2, column: 3 }]);
  });

  it.each([
    ["a translate call in an attribute", '<s-page heading={shopify.i18n.translate("edit")} />'],
    ["a translate call as text", '<s-text>{shopify.i18n.translate("loading")}</s-text>'],
    ["a variable", "<s-text>{name}</s-text>"],
    ["a template with an expression", "<s-text-field label={`${count} items`} />"],
    ["text with no letters", "<s-text>{count} / 10 &nbsp;</s-text>"],
    ["a number", '<s-text-field label="2" />'],
    ["an attribute that is not text", '<s-button variant="primary" slot="secondary-actions" />'],
    ["a comment", "{/* Loading customer */}<s-box />"],
  ])("passes %s", (_name, code) => {
    expect(allFlagsFor(code)).toEqual([]);
  });
});
