import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { readExtensionTagShapes } from "@/scripts/read-extension-types.mjs";

import { readBuiltRulesMarkdown } from "../built-registry";
import { parseRulesMarkdown } from "../rules/parse-rules";
import { RULE_TOPICS } from "../rules/schema";
import { checkExtensionDesign } from "./check-extension-design";
import { LABELLED_TAGS } from "./check-forms";
import { EXTENSION_CHECKS } from "./extension-checks";
import { type ExtensionTargetSurface } from "./extension-targets";

function surfaceOf(target: string | undefined): ExtensionTargetSurface {
  return target?.startsWith("customer-account.") ? "customer-account" : "checkout";
}

function ruleIds(code: string, target?: string, surface: ExtensionTargetSurface = surfaceOf(target)): string[] {
  return checkExtensionDesign({ code, target, surface }).flags.map((flag) => flag.ruleId);
}

// Written in pieces, so this file holds no string that looks like a real token to a secret scanner.
function fakeToken(prefix: "shpat" | "sk_live"): string {
  return `${prefix}_${"0123456789abcdef".repeat(2)}`;
}

const BLOCK = "purchase.checkout.block.render";
const ACCOUNT_BLOCK = "customer-account.order-status.block.render";
const FULL_PAGE = "customer-account.page.render";

function readLintRules() {
  return RULE_TOPICS.flatMap((topic) =>
    parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic).rules.filter(
      (rule) =>
        rule.check === "lint" &&
        (rule.surfaces.includes("checkout") || rule.surfaces.includes("customer-account")) &&
        (rule.id.startsWith("EXT-") || rule.id.startsWith("CAC-")),
    ),
  );
}

describe("the extension lint rules", () => {
  it("each have a check, so a new lint rule cannot go unchecked", () => {
    const lintRules = readLintRules();
    const missing = lintRules.filter((rule) => !hasDedicatedExample(rule.id)).map((rule) => rule.id);

    expect(missing).toEqual([]);
    expect(lintRules.length).toBeGreaterThan(20);
  });

  it("are checked on exactly the surfaces the rule names, and no check has a rule that is not a lint rule", () => {
    const lintRules = readLintRules();

    for (const rule of lintRules) {
      const surfaces = EXTENSION_CHECKS.filter((check) => check.ruleId === rule.id).map((check) => [...check.surfaces].sort());
      expect(surfaces.length, `${rule.id} has no check`).toBeGreaterThan(0);
      for (const checkSurfaces of surfaces) {
        expect(checkSurfaces, rule.id).toEqual(rule.surfaces.filter((surface) => surface !== "admin" && surface !== "pos").sort());
      }
    }
    const lintRuleIds = lintRules.map((rule) => rule.id);
    expect(EXTENSION_CHECKS.filter((check) => !lintRuleIds.includes(check.ruleId)).map((check) => check.ruleId)).toEqual([]);
  });
});

function hasDedicatedExample(ruleId: string): boolean {
  const samples: Record<string, { code: string; target: string }> = {
    "EXT-TGT-01": { code: "<s-announcement>Free shipping</s-announcement>", target: BLOCK },
    "EXT-TGT-02": { code: "<s-text>Street</s-text>", target: "purchase.address-autocomplete.suggest" },
    "EXT-TGT-13": { code: "<div></div>", target: BLOCK },
    "EXT-TGT-15": { code: "<s-page></s-page>", target: BLOCK },
    "EXT-PRE-01": { code: 'import { render } from "react";', target: BLOCK },
    "EXT-CMP-02": { code: "<s-button>OK</s-button>", target: BLOCK },
    "EXT-CMP-03": { code: "<s-button onClick={async () => { await save(); }}>Save</s-button>", target: BLOCK },
    "EXT-CMP-06": { code: "<s-clickable><s-button>Details</s-button></s-clickable>", target: BLOCK },
    "EXT-CMP-07": { code: "<s-modal><s-modal></s-modal></s-modal>", target: BLOCK },
    "EXT-CMP-08": { code: "<s-scroll-box><s-scroll-box></s-scroll-box></s-scroll-box>", target: BLOCK },
    "EXT-CMP-12": { code: '<s-stack><s-icon interestFor="tipp"></s-icon><s-tooltip id="tip">Soon</s-tooltip></s-stack>', target: BLOCK },
    "EXT-CMP-18": { code: "<s-image></s-image>", target: BLOCK },
    "EXT-CMP-21": { code: '<s-icon type="shopping-bag"></s-icon>', target: BLOCK },
    "EXT-FRM-01": { code: "<s-text-field></s-text-field>", target: BLOCK },
    "EXT-FRM-06": { code: '<s-form><s-button type="submit">Save</s-button><s-button type="submit">Close</s-button></s-form>', target: FULL_PAGE },
    "EXT-FDB-01": { code: "<s-spinner></s-spinner>", target: BLOCK },
    "EXT-BLK-02": { code: "buyerJourney.intercept(() => {});", target: BLOCK },
    "EXT-CPY-01": { code: "<s-text>Save note</s-text>", target: BLOCK },
    "EXT-ACC-01": { code: "<s-scroll-box></s-scroll-box>", target: BLOCK },
    "EXT-ACC-02": { code: "<s-clickable><s-icon></s-icon></s-clickable>", target: BLOCK },
    "EXT-PRV-09": { code: `const apiKey = "${fakeToken("sk_live")}";`, target: BLOCK },
    "CAC-PAG-01": { code: "render(<s-stack></s-stack>, document.body);", target: FULL_PAGE },
  };
  const sample = samples[ruleId];
  return sample !== undefined && ruleIds(sample.code, sample.target).includes(ruleId);
}

describe("targets and the components they allow (EXT-TGT-01, 02, 15)", () => {
  it("flags s-announcement off the thank-you announcement target and allows it there", () => {
    const bad = "<s-announcement>Free shipping over $50</s-announcement>";

    expect(ruleIds(bad, BLOCK)).toContain("EXT-TGT-01");
    expect(ruleIds(bad, "purchase.thank-you.announcement.render")).not.toContain("EXT-TGT-01");
    expect(ruleIds("<s-announcement>Order update</s-announcement>", "customer-account.order-status.announcement.render")).not.toContain("EXT-TGT-01");
  });

  it("flags an s-* tag on an address autocomplete target and allows a file that renders nothing", () => {
    expect(ruleIds("<s-text>151 O'Connor St</s-text>", "purchase.address-autocomplete.suggest")).toContain("EXT-TGT-02");
    expect(ruleIds("export function suggest() { return { id: \"1\", label: \"151 O'Connor St\" }; }", "purchase.address-autocomplete.format-suggestion")).not.toContain("EXT-TGT-02");
  });

  it("flags a component the target does not allow, and allows the same one on a target that does", () => {
    expect(ruleIds("<s-page heading={title}></s-page>", BLOCK)).toContain("EXT-TGT-15");
    expect(ruleIds("<s-page heading={title}></s-page>", FULL_PAGE)).not.toContain("EXT-TGT-15");
    expect(ruleIds("<s-text>{title}</s-text>", "purchase.checkout.chat.render")).toContain("EXT-TGT-15");
    expect(ruleIds("<s-chat></s-chat>", "purchase.checkout.chat.render")).not.toContain("EXT-TGT-15");
    expect(ruleIds('<s-image alt="" src={url}></s-image>', "purchase.checkout.gift-card.render")).toContain("EXT-TGT-15");
    expect(ruleIds('<s-image alt="" src={url}></s-image>', BLOCK)).not.toContain("EXT-TGT-15");
  });

  it("names a tag that is in no surface as not a component Polish knows", () => {
    const { flags } = checkExtensionDesign({ code: "<s-fancy-card></s-fancy-card>", target: BLOCK, surface: "checkout" });

    expect(flags.map((flag) => flag.ruleId)).toEqual(["EXT-TGT-15"]);
    expect(flags[0].message).toContain("not a checkout component");
  });

  it("does not report one s-announcement twice, nor an address tag twice", () => {
    expect(ruleIds("<s-announcement>Hello</s-announcement>", BLOCK)).toEqual(["EXT-TGT-01", "EXT-CPY-01"]);
    expect(ruleIds("<s-text>{street}</s-text>", "purchase.address-autocomplete.suggest")).toEqual(["EXT-TGT-02"]);
  });

  it("does not judge a capitalised component, a fragment or an HTML element as an s-* tag", () => {
    expect(ruleIds("<><Offer /></>", "purchase.checkout.chat.render")).not.toContain("EXT-TGT-15");
  });

  it("with no target given, skips the target checks and says so", () => {
    const result = checkExtensionDesign({ code: "<s-page></s-page>", surface: "checkout" });

    expect(result.flags.map((flag) => flag.ruleId)).not.toContain("EXT-TGT-15");
    expect(result.skippedNote).toContain("No target given");
    expect(result.skippedNote).toContain("EXT-TGT-15");
  });
});

describe("a target of the other surface, or an unknown or deprecated target", () => {
  it("says a customer account target is not a checkout target, and runs no checks that need a target", () => {
    const result = checkExtensionDesign({ code: "render(<s-stack></s-stack>, document.body);", target: FULL_PAGE, surface: "checkout" });

    expect(result.skippedNote).toContain("customer account target");
    expect(result.skippedNote).toContain('surface "checkout"');
    expect(result.flags.map((flag) => flag.ruleId)).not.toContain("CAC-PAG-01");
  });

  it("says a checkout target is not a customer account target", () => {
    const result = checkExtensionDesign({ code: "<s-announcement>Hi</s-announcement>", target: BLOCK, surface: "customer-account" });

    expect(result.skippedNote).toContain("checkout target");
    expect(result.skippedNote).toContain('surface "customer-account"');
    expect(result.flags.map((flag) => flag.ruleId)).not.toContain("EXT-TGT-01");
  });

  it("does not run a checkout-only rule on a customer account file, nor a customer-account-only rule on checkout", () => {
    expect(ruleIds("buyerJourney.intercept(() => {});", ACCOUNT_BLOCK)).not.toContain("EXT-BLK-02");
    expect(ruleIds("render(<s-stack></s-stack>, document.body);", BLOCK, "checkout")).not.toContain("CAC-PAG-01");
  });

  it("answers a deprecated Checkout:: name with the current target", () => {
    const result = checkExtensionDesign({ code: "<s-text>{x}</s-text>", target: "Checkout::Dynamic::Render", surface: "checkout" });

    expect(result.skippedNote).toContain("purchase.checkout.block.render");
  });

  it("lists the known targets of the asked surface only", () => {
    const result = checkExtensionDesign({ code: "<s-text>{x}</s-text>", target: "purchase.nope", surface: "customer-account" });

    expect(result.skippedNote).toContain("customer-account.page.render");
    expect(result.skippedNote).not.toContain("purchase.checkout.block.render");
  });
});

describe("old style, raw markup and CSS (EXT-PRE-01, EXT-TGT-13)", () => {
  it("flags raw HTML and class names, and allows an s-* tag and a capitalised component", () => {
    expect(ruleIds('<div className="offer">Add gift wrap</div>', BLOCK)).toContain("EXT-TGT-13");
    expect(ruleIds("<s-text>{title}</s-text>", BLOCK)).not.toContain("EXT-TGT-13");
    expect(ruleIds("<Offer />", BLOCK)).not.toContain("EXT-TGT-13");
  });

  it("flags a style attribute and a style element, and a CSS file", () => {
    expect(ruleIds('<s-text style={{ color: "red" }}>{x}</s-text>', BLOCK)).toContain("EXT-TGT-13");
    expect(ruleIds("<style>.a { color: red }</style>", BLOCK)).toContain("EXT-TGT-13");
    expect(checkExtensionDesign({ code: ".a { color: red }", language: "css", surface: "checkout" }).flags.map((flag) => flag.ruleId)).toEqual(["EXT-TGT-13"]);
  });

  it("flags a React import and allows Preact", () => {
    expect(ruleIds('import { render } from "react-dom";', BLOCK)).toContain("EXT-PRE-01");
    expect(ruleIds('import { render } from "preact";', BLOCK)).not.toContain("EXT-PRE-01");
    expect(ruleIds("export default reactExtension(\"purchase.checkout.block.render\", () => null);", BLOCK)).toContain("EXT-PRE-01");
  });
});

describe("buttons (EXT-CMP-02, EXT-CMP-03)", () => {
  it("flags OK as a whole button label and allows a named action", () => {
    expect(ruleIds("<s-button>OK</s-button>", BLOCK)).toContain("EXT-CMP-02");
    expect(ruleIds("<s-button>Add gift wrap</s-button>", BLOCK)).not.toContain("EXT-CMP-02");
    expect(ruleIds('<s-button>{translate("ok")}</s-button>', BLOCK)).not.toContain("EXT-CMP-02");
  });

  it("flags an async click with no loading and allows a loading prop", () => {
    expect(ruleIds("<s-button onClick={async () => { await save(); }}>{label}</s-button>", BLOCK)).toContain("EXT-CMP-03");
    expect(ruleIds("<s-button loading={saving} onClick={save}>{label}</s-button>", BLOCK)).not.toContain("EXT-CMP-03");
  });

  it("flags a named async handler, and allows a handler declared as a plain function", () => {
    const asyncHandler = "async function save() { await go(); }\nconst view = <s-button onClick={save}>{label}</s-button>;";
    const plainHandler = "function save() { go(); }\nconst view = <s-button onClick={save}>{label}</s-button>;";

    expect(ruleIds(asyncHandler, BLOCK)).toContain("EXT-CMP-03");
    expect(ruleIds(plainHandler, BLOCK)).not.toContain("EXT-CMP-03");
  });

  it("does not flag an async click on a button that spreads props, because the spread may carry loading", () => {
    expect(ruleIds("<s-button {...buttonProps} onClick={async () => { await save(); }}>{label}</s-button>", BLOCK)).not.toContain("EXT-CMP-03");
  });
});

describe("nesting, tooltips and images (EXT-CMP-06, 07, 08, 12, 18)", () => {
  it("flags a button inside a clickable, a modal inside a modal and a scroll box inside a scroll box", () => {
    expect(ruleIds("<s-clickable><s-button>{label}</s-button></s-clickable>", BLOCK)).toContain("EXT-CMP-06");
    expect(ruleIds("<s-clickable><s-text>{label}</s-text></s-clickable>", BLOCK)).not.toContain("EXT-CMP-06");
    expect(ruleIds('<s-modal id="outer" heading={a}><s-modal id="inner" heading={b}></s-modal></s-modal>', BLOCK)).toContain("EXT-CMP-07");
    expect(ruleIds('<s-scroll-box accessibilityLabel={a}><s-scroll-box accessibilityLabel={b}>{rows}</s-scroll-box></s-scroll-box>', BLOCK)).toContain("EXT-CMP-08");
  });

  it("flags a tooltip id and an interestFor that are both written in the same tree and do not match", () => {
    const mismatch = '<s-stack><s-icon type="info" interestFor="tipp"></s-icon><s-tooltip id="tip">{hint}</s-tooltip></s-stack>';
    const paired = '<s-stack><s-icon type="info" interestFor="tip"></s-icon><s-tooltip id="tip">{hint}</s-tooltip></s-stack>';

    expect(ruleIds(mismatch, BLOCK)).toContain("EXT-CMP-12");
    expect(ruleIds(paired, BLOCK)).not.toContain("EXT-CMP-12");
  });

  it("allows a tooltip whose other half can be somewhere else", () => {
    expect(ruleIds('<s-tooltip id="tip">{hint}</s-tooltip>', BLOCK)).not.toContain("EXT-CMP-12");
    expect(ruleIds('<s-icon type="info" interestFor="tip"></s-icon>', BLOCK)).not.toContain("EXT-CMP-12");
    expect(ruleIds("<s-stack><s-icon type=\"info\" interestFor={tipId}></s-icon><s-tooltip id=\"tip\">{hint}</s-tooltip></s-stack>", BLOCK)).not.toContain("EXT-CMP-12");
    expect(ruleIds("<s-stack><s-icon type=\"info\" interestFor=\"tipp\"></s-icon><s-tooltip id={tipId}>{hint}</s-tooltip></s-stack>", BLOCK)).not.toContain("EXT-CMP-12");
    expect(ruleIds('<s-stack><s-icon type="info" {...triggerProps}></s-icon><s-tooltip id="tip">{hint}</s-tooltip><s-link interestFor="other"></s-link></s-stack>', BLOCK)).not.toContain("EXT-CMP-12");
  });

  it("flags an image with no alt and allows alt, including an empty alt and one that is an expression", () => {
    expect(ruleIds('<s-image src="https://cdn.example/gift.png"></s-image>', BLOCK)).toContain("EXT-CMP-18");
    expect(ruleIds('<s-image src="https://cdn.example/gift.png" alt={label}></s-image>', BLOCK)).not.toContain("EXT-CMP-18");
    expect(ruleIds('<s-image src="https://cdn.example/gift.png" alt=""></s-image>', BLOCK)).not.toContain("EXT-CMP-18");
    expect(ruleIds('<s-image src="https://cdn.example/gift.png" {...imageProps}></s-image>', BLOCK)).not.toContain("EXT-CMP-18");
  });
});

describe("icon names (EXT-CMP-21)", () => {
  it("flags an icon name that is not in the list and allows a listed name, an empty name and a variable", () => {
    expect(ruleIds('<s-icon type="shopping-bag"></s-icon>', BLOCK)).toContain("EXT-CMP-21");
    expect(ruleIds('<s-badge icon="gift"></s-badge>', BLOCK)).toContain("EXT-CMP-21");
    expect(ruleIds('<s-icon type="cart"></s-icon>', BLOCK)).not.toContain("EXT-CMP-21");
    expect(ruleIds('<s-icon type=""></s-icon>', BLOCK)).not.toContain("EXT-CMP-21");
    expect(ruleIds("<s-icon type={iconName}></s-icon>", BLOCK)).not.toContain("EXT-CMP-21");
  });
});

describe("secrets (EXT-PRV-09)", () => {
  it("flags a token and a key kept in a variable named like a secret, on both surfaces", () => {
    expect(ruleIds(`const token = "${fakeToken("shpat")}";`, BLOCK)).toContain("EXT-PRV-09");
    expect(ruleIds('const settings = { apiKey: "abcd1234abcd1234abcd1234" };', ACCOUNT_BLOCK)).toContain("EXT-PRV-09");
  });

  it("allows an ordinary string and the word token on its own", () => {
    expect(ruleIds('const token = await shopify.sessionToken.get();', BLOCK)).not.toContain("EXT-PRV-09");
    expect(ruleIds('const label = "tokenize";', BLOCK)).not.toContain("EXT-PRV-09");
  });
});

describe("fields and forms (EXT-FRM-01, EXT-FRM-06)", () => {
  it("flags a field with no label and allows one that has a label or an accessible name", () => {
    expect(ruleIds('<s-text-field name="note"></s-text-field>', BLOCK)).toContain("EXT-FRM-01");
    expect(ruleIds("<s-text-field label={label} name=\"note\"></s-text-field>", BLOCK)).not.toContain("EXT-FRM-01");
    expect(ruleIds("<s-text-field accessibilityLabel={label} name=\"note\"></s-text-field>", BLOCK)).not.toContain("EXT-FRM-01");
    expect(ruleIds("<s-text-field {...fieldProps}></s-text-field>", BLOCK)).not.toContain("EXT-FRM-01");
  });

  it.each(["s-choice-list", "s-drop-zone", "s-consent-checkbox", "s-consent-phone-field", "s-checkbox", "s-switch", "s-select"])("flags %s with no label", (tag) => {
    expect(ruleIds(`<${tag} name="x"></${tag}>`, BLOCK)).toContain("EXT-FRM-01");
    expect(ruleIds(`<${tag} name="x" label={label}></${tag}>`, BLOCK)).not.toContain("EXT-FRM-01");
  });

  it("allows a checkbox that is named by its text or an expression between the tags", () => {
    expect(ruleIds("<s-checkbox name=\"gift\">{label}</s-checkbox>", BLOCK)).not.toContain("EXT-FRM-01");
    expect(ruleIds('<s-switch name="gift"><s-text slot="label">{label}</s-text></s-switch>', BLOCK)).not.toContain("EXT-FRM-01");
  });

  it("does not ask a date picker for a label it has no prop for", () => {
    expect(ruleIds('<s-date-picker name="when"></s-date-picker>', BLOCK)).not.toContain("EXT-FRM-01");
  });

  it("flags a second submit button in one form and allows a submit and a plain button", () => {
    const two = '<s-form><s-button type="submit">{a}</s-button><s-button type="submit">{b}</s-button></s-form>';
    const one = '<s-form><s-button type="submit">{a}</s-button><s-button type="button">{b}</s-button></s-form>';

    expect(ruleIds(two, FULL_PAGE)).toContain("EXT-FRM-06");
    expect(ruleIds(one, FULL_PAGE)).not.toContain("EXT-FRM-06");
  });
});

describe("spinners (EXT-FDB-01)", () => {
  it("flags a spinner with no name and nothing beside it, and allows an accessibility label", () => {
    expect(ruleIds("<s-spinner></s-spinner>", BLOCK)).toContain("EXT-FDB-01");
    expect(ruleIds("<s-stack><s-spinner /></s-stack>", BLOCK)).toContain("EXT-FDB-01");
    expect(ruleIds("<s-stack><s-spinner /><s-icon type=\"info\" /></s-stack>", BLOCK)).toContain("EXT-FDB-01");
    expect(ruleIds("<s-spinner accessibilityLabel={label}></s-spinner>", BLOCK)).not.toContain("EXT-FDB-01");
  });

  it.each([
    ["an s-text", "<s-stack><s-spinner /><s-text>{label}</s-text></s-stack>"],
    ["an s-paragraph", "<s-stack><s-spinner /><s-paragraph>{label}</s-paragraph></s-stack>"],
    ["an s-heading", "<s-stack><s-spinner /><s-heading>{label}</s-heading></s-stack>"],
    ["an expression", "<s-stack><s-spinner />{label}</s-stack>"],
    ["a component", "<s-stack><s-spinner /><Caption /></s-stack>"],
    ["written text", "<s-stack><s-spinner />Loading</s-stack>"],
    ["a spread", "<s-spinner {...spinnerProps} />"],
  ])("does not flag a spinner beside %s", (_name, code) => {
    expect(ruleIds(code, BLOCK)).not.toContain("EXT-FDB-01");
  });
});

describe("buyerJourney.intercept (EXT-BLK-02)", () => {
  it.each([
    "buyerJourney.intercept(() => {});",
    "shopify.buyerJourney.intercept(() => ({ behavior: 'allow' }));",
    "shopify.buyerJourney?.intercept(() => ({ behavior: 'allow' }));",
    "shopify.buyerJourney ?. intercept(rule);",
    "const { intercept } = shopify.buyerJourney;",
    "const { intercept: block } = shopify.buyerJourney;",
    "const { completed, intercept } = shopify.buyerJourney;",
    "const { buyerJourney: { intercept } } = shopify;",
    "const run = shopify.buyerJourney['intercept'];",
    "useBuyerJourneyIntercept(() => ({ behavior: 'allow' }));",
  ])("flags %s", (code) => {
    expect(ruleIds(code, BLOCK)).toContain("EXT-BLK-02");
  });

  it.each([
    "// buyerJourney.intercept is deprecated\nconst ready = true;",
    'const note = "buyerJourney.intercept";',
    "const { completed } = shopify.buyerJourney;",
    "shopify.buyerJourney.completed.value;",
    "const { intercept } = otherThing;",
  ])("does not flag %s", (code) => {
    expect(ruleIds(code, BLOCK)).not.toContain("EXT-BLK-02");
  });
});

describe("text a buyer reads (EXT-CPY-01)", () => {
  it("flags text written between the tags and allows a translated string", () => {
    expect(ruleIds("<s-button>Save note</s-button>", BLOCK)).toContain("EXT-CPY-01");
    expect(ruleIds('<s-button>{shopify.i18n.translate("saveNote")}</s-button>', BLOCK)).not.toContain("EXT-CPY-01");
  });

  it("flags a plain string inside braces between the tags", () => {
    expect(ruleIds('<s-text>{"Save note"}</s-text>', BLOCK)).toContain("EXT-CPY-01");
    expect(ruleIds("<s-text>{'Save note'}</s-text>", BLOCK)).toContain("EXT-CPY-01");
    expect(ruleIds("<s-text>{`Save note`}</s-text>", BLOCK)).toContain("EXT-CPY-01");
  });

  it("allows a template with a value, a number and a symbol", () => {
    expect(ruleIds("<s-text>{`${count} items`}</s-text>", BLOCK)).not.toContain("EXT-CPY-01");
    expect(ruleIds('<s-text>{"12"}</s-text>', BLOCK)).not.toContain("EXT-CPY-01");
    expect(ruleIds('<s-text>{" - "}</s-text>', BLOCK)).not.toContain("EXT-CPY-01");
  });

  it.each(["heading", "label", "placeholder", "error", "accessibilityLabel", "alt", "details", "subheading", "title", "prefix", "suffix"])("flags a written %s", (name) => {
    expect(ruleIds(`<s-text-field ${name}="Delivery note"></s-text-field>`, BLOCK)).toContain("EXT-CPY-01");
    expect(ruleIds(`<s-text-field ${name}={translated}></s-text-field>`, BLOCK)).not.toContain("EXT-CPY-01");
  });

  it("allows an empty alt, which marks an image as decoration, and an attribute that is not read", () => {
    expect(ruleIds('<s-image src={url} alt=""></s-image>', BLOCK)).not.toContain("EXT-CPY-01");
    expect(ruleIds('<s-text-field name="Delivery note" value="Gift"></s-text-field>', BLOCK)).not.toContain("EXT-CPY-01");
  });

  it("flags HTML in a locale value, on the line where it is written", () => {
    const locale = '{\n  "title": "Gift wrap",\n  "save": "Save <b>note</b>"\n}';
    const { flags } = checkExtensionDesign({ code: locale, target: BLOCK, surface: "checkout" });
    const html = flags.filter((flag) => flag.ruleId === "EXT-CPY-01");

    expect(html).toHaveLength(1);
    expect(html[0].line).toBe(3);
    expect(ruleIds('{ "saveNote": "Save note" }', BLOCK)).not.toContain("EXT-CPY-01");
  });
});

describe("accessible names (EXT-ACC-01, EXT-ACC-02)", () => {
  it("flags a scroll box with no label and allows one with a label or a spread", () => {
    expect(ruleIds('<s-scroll-box maxBlockSize="200px">{rows}</s-scroll-box>', BLOCK)).toContain("EXT-ACC-01");
    expect(ruleIds("<s-scroll-box accessibilityLabel={label}>{rows}</s-scroll-box>", BLOCK)).not.toContain("EXT-ACC-01");
    expect(ruleIds("<s-scroll-box {...boxProps}>{rows}</s-scroll-box>", BLOCK)).not.toContain("EXT-ACC-01");
  });

  it("flags an icon-only clickable and allows one with a name, with text, or with an image that has alt", () => {
    expect(ruleIds('<s-clickable><s-icon type="info"></s-icon></s-clickable>', BLOCK)).toContain("EXT-ACC-02");
    expect(ruleIds('<s-clickable accessibilityLabel={label}><s-icon type="info"></s-icon></s-clickable>', BLOCK)).not.toContain("EXT-ACC-02");
    expect(ruleIds('<s-clickable><s-icon type="info"></s-icon>{label}</s-clickable>', BLOCK)).not.toContain("EXT-ACC-02");
    expect(ruleIds('<s-clickable><s-icon type="info"></s-icon>Details</s-clickable>', BLOCK)).not.toContain("EXT-ACC-02");
    expect(ruleIds("<s-clickable><s-image src={url} alt={label}></s-image></s-clickable>", BLOCK)).not.toContain("EXT-ACC-02");
    expect(ruleIds('<s-clickable><s-image src={url} {...imageProps}></s-image></s-clickable>', BLOCK)).not.toContain("EXT-ACC-02");
  });
});

describe("the root of a full page (CAC-PAG-01)", () => {
  it("flags a rendered root that is an s-* tag other than s-page", () => {
    expect(ruleIds("render(<s-stack><s-text>{x}</s-text></s-stack>, document.body);", FULL_PAGE)).toContain("CAC-PAG-01");
    expect(ruleIds("function Plans() { return <s-stack>{x}</s-stack>; }\nrender(<Plans />, document.body);", FULL_PAGE)).toContain("CAC-PAG-01");
    expect(ruleIds("export default function () { return <s-stack><s-text>{x}</s-text></s-stack>; }", "customer-account.order.page.render")).toContain("CAC-PAG-01");
    expect(ruleIds("const Plans = () => <><s-stack>{x}</s-stack></>;\nrender(<Plans />, document.body);", FULL_PAGE)).toContain("CAC-PAG-01");
  });

  it("allows an s-page root, a fragment around it, and a root it cannot see", () => {
    expect(ruleIds("function Plans() { return <s-page heading={x}>{y}</s-page>; }\nrender(<Plans />, document.body);", FULL_PAGE)).not.toContain("CAC-PAG-01");
    expect(ruleIds("export default function () { return <><s-page heading={x}></s-page></>; }", FULL_PAGE)).not.toContain("CAC-PAG-01");
    expect(ruleIds("export default function () { return null; }", FULL_PAGE)).not.toContain("CAC-PAG-01");
  });

  it("does not flag the entry file that renders an imported component", () => {
    const entry = 'import { Plans } from "./Plans";\nexport default function extension() { render(<Plans />, document.body); }';

    expect(ruleIds(entry, FULL_PAGE)).not.toContain("CAC-PAG-01");
  });

  it("does not flag a helper component file", () => {
    const helper = "export function PlanRow({ plan }) { return <s-stack direction=\"inline\"><s-text>{plan.name}</s-text></s-stack>; }";

    expect(ruleIds(helper, FULL_PAGE)).not.toContain("CAC-PAG-01");
  });

  it("does not flag a component that is not the rendered one, or that sits inside the page", () => {
    const code = "function Row() { return <s-stack>{x}</s-stack>; }\nfunction Plans() { return <s-page heading={t}><Row /></s-page>; }\nrender(<Plans />, document.body);";

    expect(ruleIds(code, FULL_PAGE)).not.toContain("CAC-PAG-01");
  });

  it("does not run on a block target", () => {
    expect(ruleIds("render(<s-stack>{x}</s-stack>, document.body);", ACCOUNT_BLOCK)).not.toContain("CAC-PAG-01");
  });
});

describe("correct extensions, written the way a team writes them", () => {
  it.each([
    ["fixtures/checkout-delivery-note.tsx.txt", "purchase.checkout.block.render", "checkout"],
    ["fixtures/customer-account-plans-page.tsx.txt", "customer-account.page.render", "customer-account"],
  ] as const)("get no flag from %s", (file, target, surface) => {
    const code = readFileSync(join(__dirname, file), "utf8");
    const result = checkExtensionDesign({ code, target, surface, language: "tsx" });

    expect(result.flags).toEqual([]);
    expect(result.skippedNote).toBeNull();
  });
});

describe("the tags that need a label", () => {
  it("are the tags whose types in the installed package have a label prop", () => {
    const tagsWithLabel = (surface: ExtensionTargetSurface) =>
      Object.entries(readExtensionTagShapes(surface))
        .filter(([, shape]) => "label" in shape.props)
        .map(([tag]) => tag)
        .sort();

    expect([...LABELLED_TAGS].sort()).toEqual(tagsWithLabel("checkout"));
    expect([...LABELLED_TAGS].sort()).toEqual(tagsWithLabel("customer-account"));
  }, 60_000);
});

describe("awkward but correct code passes, and awkward wrong code is still caught", () => {
  it("counts only submit buttons that are written out, not the branches of a ternary", () => {
    const branches = "<s-form>{isEditing ? <s-button type=\"submit\">{save}</s-button> : <s-button type=\"submit\">{create}</s-button>}</s-form>";
    const written = '<s-form><s-stack><s-button type="submit">{save}</s-button></s-stack><s-button type="submit">{create}</s-button></s-form>';

    expect(ruleIds(branches, FULL_PAGE)).not.toContain("EXT-FRM-06");
    expect(ruleIds(written, FULL_PAGE)).toContain("EXT-FRM-06");
  });

  it("flags intercept reached through a string key, an alias and a destructured buyerJourney", () => {
    expect(ruleIds('shopify["buyerJourney"].intercept(() => 1);', BLOCK)).toContain("EXT-BLK-02");
    expect(ruleIds("const bj = shopify.buyerJourney;\nbj.intercept(() => 1);", BLOCK)).toContain("EXT-BLK-02");
    expect(ruleIds("const { buyerJourney } = shopify;\nbuyerJourney.intercept(() => 1);", BLOCK)).toContain("EXT-BLK-02");
    expect(ruleIds("const bj = shopify.buyerJourney;\nbj.completed.value;", BLOCK)).not.toContain("EXT-BLK-02");
    expect(ruleIds("myBuyerJourney.intercept(1);\nbuyerJourney.interceptors;", BLOCK)).not.toContain("EXT-BLK-02");
  });

  it("does not take an email in angle brackets for HTML in a locale value", () => {
    expect(ruleIds('{ "contact": "Write to <support@example.com>" }', BLOCK)).not.toContain("EXT-CPY-01");
    expect(ruleIds('{ "contact": "Write to <a href=\\"x\\">support</a>" }', BLOCK)).toContain("EXT-CPY-01");
    expect(ruleIds('{ "<b>key</b>": "plain" }', BLOCK)).not.toContain("EXT-CPY-01");
  });

  it("reads the root of a full page from the function that is rendered, not from a function inside it", () => {
    const nested = [
      "function App() {",
      "  function Row() { return <s-stack>{x}</s-stack>; }",
      "  const renderHeader = () => <s-stack>{y}</s-stack>;",
      "  const rows = items.map((item) => { return <s-stack key={item}>{item}</s-stack>; });",
      "  return <s-page heading={heading}><Row />{renderHeader()}{rows}</s-page>;",
      "}",
      "render(<App />, document.body);",
    ].join("\n");
    const hooksThenWrongRoot = "function App() {\n  useEffect(() => { go(); }, []);\n  if (!ready) { return null; }\n  return <s-stack>{x}</s-stack>;\n}\nrender(<App />, document.body);";
    const typedReturn = "function App(): JSX.Element {\n  return <s-stack>{x}</s-stack>;\n}\nrender(<App />, document.body);";
    const wrappedArrow = "const App = memo(() => <s-stack>{x}</s-stack>);\nrender(<App />, document.body);";

    expect(ruleIds(nested, FULL_PAGE)).not.toContain("CAC-PAG-01");
    expect(ruleIds(hooksThenWrongRoot, FULL_PAGE)).toContain("CAC-PAG-01");
    expect(ruleIds(typedReturn, FULL_PAGE)).toContain("CAC-PAG-01");
    expect(ruleIds(wrappedArrow, FULL_PAGE)).toContain("CAC-PAG-01");
  });

  it("flags a fragment of s-* tags with no s-page, and allows a fragment that has one", () => {
    const withoutPage = "function App() { return <><s-stack>{x}</s-stack><s-modal id=\"m\" heading={h} /></>; }\nrender(<App />, document.body);";
    const withPage = "function App() { return <><s-page heading={h}>{x}</s-page><s-modal id=\"m\" heading={h} /></>; }\nrender(<App />, document.body);";

    expect(ruleIds(withoutPage, FULL_PAGE)).toContain("CAC-PAG-01");
    expect(ruleIds(withPage, FULL_PAGE)).not.toContain("CAC-PAG-01");
  });

  it("allows a tooltip pair where the trigger is a popover's, and an icon with listed name inside a badge", () => {
    expect(ruleIds('<s-stack><s-button interestFor="p" /><s-popover id="p" /><s-tooltip id="t">{hint}</s-tooltip></s-stack>', BLOCK)).not.toContain("EXT-CMP-12");
    expect(ruleIds('<s-badge icon="check-circle">{label}</s-badge>', BLOCK)).not.toContain("EXT-CMP-21");
  });

  it("allows an async handler on a callback wrapper to be seen, and a handler from another file to pass", () => {
    expect(ruleIds("const save = useCallback(async () => { await go(); }, []);\nconst view = <s-button onClick={save}>{label}</s-button>;", BLOCK)).toContain("EXT-CMP-03");
    expect(ruleIds('import { save } from "./save";\nconst view = <s-button onClick={save}>{label}</s-button>;', BLOCK)).not.toContain("EXT-CMP-03");
  });

  it("does not stop on an empty file, an unfinished tag or a comment-only file", () => {
    expect(ruleIds("", BLOCK)).toEqual([]);
    expect(ruleIds("<s-stack><s-text>{x", BLOCK)).toEqual([]);
    expect(ruleIds("// nothing here", FULL_PAGE)).toEqual([]);
  });
});
