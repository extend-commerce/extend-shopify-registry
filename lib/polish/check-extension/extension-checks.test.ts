import { describe, expect, it } from "vitest";

import { readBuiltRulesMarkdown } from "../built-registry";
import { parseRulesMarkdown } from "../rules/parse-rules";
import { RULE_TOPICS } from "../rules/schema";
import { checkExtensionDesign } from "./check-extension-design";
import { findDeprecatedExtensionTarget, findExtensionTarget, readExtensionTargets } from "./read-extension-targets";

function ruleIds(code: string, target?: string): string[] {
  return checkExtensionDesign({ code, target }).flags.map((flag) => flag.ruleId);
}

describe("the extension targets, read from the installed package", () => {
  const { current, deprecated } = readExtensionTargets();

  it("includes the checkout block, the thank-you announcement and the address targets", () => {
    expect(findExtensionTarget("purchase.checkout.block.render")?.tags).not.toContain("s-announcement");
    expect(findExtensionTarget("purchase.thank-you.announcement.render")?.tags).toContain("s-announcement");
    expect(findExtensionTarget("purchase.address-autocomplete.suggest")?.tags).toEqual([]);
    expect(findExtensionTarget("purchase.address-autocomplete.format-suggestion")?.kind).toBe("runnable");
  });

  it("gives every customer account target the page tag, and the full pages their kind", () => {
    const page = findExtensionTarget("customer-account.page.render");

    expect(page?.kind).toBe("full-page");
    expect(page?.tags).toContain("s-page");
    expect(page?.tags).toContain("s-customer-account-action");
    expect(findExtensionTarget("customer-account.order-status.block.render")?.kind).toBe("block");
  });

  it("answers a deprecated Checkout:: name with the current target", () => {
    expect(findDeprecatedExtensionTarget("Checkout::Dynamic::Render")?.replacements).toEqual(["purchase.checkout.block.render"]);
    expect(current.some((target) => target.name.startsWith("Checkout::"))).toBe(false);
    expect(deprecated.length).toBeGreaterThan(0);
  });

  it("does not list the same target twice", () => {
    const names = current.map((target) => target.name);

    expect(new Set(names).size).toBe(names.length);
  });
});

describe("the extension lint rules", () => {
  it("each have a check, so a new lint rule cannot go unchecked", () => {
    const lintRuleIds = RULE_TOPICS.flatMap((topic) =>
      parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic)
        .rules.filter(
          (rule) =>
            rule.check === "lint" &&
            (rule.surfaces.includes("checkout") || rule.surfaces.includes("customer-account")) &&
            (rule.id.startsWith("EXT-") || rule.id.startsWith("CAC-")),
        )
        .map((rule) => rule.id),
    );
    const missing = lintRuleIds.filter((ruleId) => !hasDedicatedExample(ruleId));

    expect(missing).toEqual([]);
    expect(lintRuleIds.length).toBeGreaterThan(15);
  });
});

function hasDedicatedExample(ruleId: string): boolean {
  const samples: Record<string, { code: string; target: string }> = {
    "EXT-TGT-01": { code: "<s-announcement>Free shipping</s-announcement>", target: "purchase.checkout.block.render" },
    "EXT-TGT-02": { code: "<s-text>Street</s-text>", target: "purchase.address-autocomplete.suggest" },
    "EXT-TGT-13": { code: "<div></div>", target: "purchase.checkout.block.render" },
    "EXT-PRE-01": { code: 'import { render } from "react";', target: "purchase.checkout.block.render" },
    "EXT-CMP-02": { code: "<s-button>OK</s-button>", target: "purchase.checkout.block.render" },
    "EXT-CMP-03": { code: "<s-button onClick={async () => { await save(); }}>Save</s-button>", target: "purchase.checkout.block.render" },
    "EXT-CMP-06": { code: "<s-clickable><s-button>Details</s-button></s-clickable>", target: "purchase.checkout.block.render" },
    "EXT-CMP-07": { code: "<s-modal><s-modal></s-modal></s-modal>", target: "purchase.checkout.block.render" },
    "EXT-CMP-08": { code: "<s-scroll-box><s-scroll-box></s-scroll-box></s-scroll-box>", target: "purchase.checkout.block.render" },
    "EXT-CMP-12": { code: '<><s-tooltip id="tip">Soon</s-tooltip></>', target: "purchase.checkout.block.render" },
    "EXT-CMP-18": { code: "<s-image></s-image>", target: "purchase.checkout.block.render" },
    "EXT-FRM-01": { code: "<s-text-field></s-text-field>", target: "purchase.checkout.block.render" },
    "EXT-FRM-06": { code: '<s-form><s-button type="submit">Save</s-button><s-button type="submit">Close</s-button></s-form>', target: "customer-account.page.render" },
    "EXT-FDB-01": { code: "<s-spinner></s-spinner>", target: "purchase.checkout.block.render" },
    "EXT-BLK-02": { code: "buyerJourney.intercept(() => {});", target: "purchase.checkout.block.render" },
    "EXT-CPY-01": { code: "<s-text>Save note</s-text>", target: "purchase.checkout.block.render" },
    "EXT-ACC-01": { code: "<s-scroll-box></s-scroll-box>", target: "purchase.checkout.block.render" },
    "EXT-ACC-02": { code: "<s-clickable><s-icon></s-icon></s-clickable>", target: "purchase.checkout.block.render" },
    "CAC-PAG-01": { code: "<s-stack></s-stack>", target: "customer-account.page.render" },
  };
  const sample = samples[ruleId];
  return sample !== undefined && ruleIds(sample.code, sample.target).includes(ruleId);
}

describe("extension design checks", () => {
  it("flags s-announcement off the thank-you announcement target and allows it there", () => {
    const bad = "<s-announcement>Free shipping over $50</s-announcement>";

    expect(ruleIds(bad, "purchase.checkout.block.render")).toContain("EXT-TGT-01");
    expect(ruleIds(bad, "purchase.thank-you.announcement.render")).not.toContain("EXT-TGT-01");
    expect(ruleIds("<s-announcement>Order update</s-announcement>", "customer-account.order-status.announcement.render")).not.toContain("EXT-TGT-01");
  });

  it("flags an s-* tag on an address autocomplete target and allows a file that renders nothing", () => {
    expect(ruleIds("<s-text>151 O'Connor St</s-text>", "purchase.address-autocomplete.suggest")).toContain("EXT-TGT-02");
    expect(ruleIds("export function suggest() { return { id: \"1\", label: \"151 O'Connor St\" }; }", "purchase.address-autocomplete.format-suggestion")).not.toContain("EXT-TGT-02");
  });

  it("flags raw HTML and class names, and allows an s-* tag and a capitalised component", () => {
    expect(ruleIds('<div className="offer">Add gift wrap</div>', "purchase.checkout.block.render")).toContain("EXT-TGT-13");
    expect(ruleIds("<s-text>Add gift wrap</s-text>", "purchase.checkout.block.render")).not.toContain("EXT-TGT-13");
    expect(ruleIds("<Offer />", "purchase.checkout.block.render")).not.toContain("EXT-TGT-13");
  });

  it("flags a React import and allows Preact", () => {
    expect(ruleIds('import { render } from "react-dom";', "purchase.checkout.block.render")).toContain("EXT-PRE-01");
    expect(ruleIds('import { render } from "preact";', "purchase.checkout.block.render")).not.toContain("EXT-PRE-01");
  });

  it("flags OK as a whole button label and allows a named action", () => {
    expect(ruleIds("<s-button>OK</s-button>", "purchase.checkout.block.render")).toContain("EXT-CMP-02");
    expect(ruleIds("<s-button>Add gift wrap</s-button>", "purchase.checkout.block.render")).not.toContain("EXT-CMP-02");
    expect(ruleIds('<s-button>{translate("ok")}</s-button>', "purchase.checkout.block.render")).not.toContain("EXT-CMP-02");
  });

  it("flags an async click with no loading and allows a loading prop", () => {
    expect(ruleIds('<s-button onClick={async () => { await save(); }}>Save note</s-button>', "purchase.checkout.block.render")).toContain("EXT-CMP-03");
    expect(ruleIds("<s-button loading={saving} onClick={save}>Save note</s-button>", "purchase.checkout.block.render")).not.toContain("EXT-CMP-03");
  });

  it("flags a button inside a clickable, a modal inside a modal and a scroll box inside a scroll box", () => {
    expect(ruleIds("<s-clickable><s-button>Details</s-button></s-clickable>", "purchase.checkout.block.render")).toContain("EXT-CMP-06");
    expect(ruleIds("<s-clickable><s-text>Details</s-text></s-clickable>", "purchase.checkout.block.render")).not.toContain("EXT-CMP-06");
    expect(ruleIds('<s-modal id="outer" heading="Edit"><s-modal id="inner" heading="Confirm"></s-modal></s-modal>', "purchase.checkout.block.render")).toContain("EXT-CMP-07");
    expect(ruleIds("<s-scroll-box><s-scroll-box>Rows</s-scroll-box></s-scroll-box>", "purchase.checkout.block.render")).toContain("EXT-CMP-08");
  });

  it("flags a tooltip with no trigger and allows a paired interestFor", () => {
    const loose = '<><s-icon type="info"></s-icon><s-tooltip id="tip">Ships in two days</s-tooltip></>';
    const paired = '<><s-icon type="info" interestFor="tip"></s-icon><s-tooltip id="tip">Ships in two days</s-tooltip></>';

    expect(ruleIds(loose, "purchase.checkout.block.render")).toContain("EXT-CMP-12");
    expect(ruleIds(paired, "purchase.checkout.block.render")).not.toContain("EXT-CMP-12");
  });

  it("flags an image with no alt and allows alt, including an empty alt", () => {
    expect(ruleIds('<s-image src="https://cdn.example/gift.png"></s-image>', "purchase.checkout.block.render")).toContain("EXT-CMP-18");
    expect(ruleIds('<s-image src="https://cdn.example/gift.png" alt="Gift wrap"></s-image>', "purchase.checkout.block.render")).not.toContain("EXT-CMP-18");
    expect(ruleIds('<s-image src="https://cdn.example/gift.png" alt=""></s-image>', "purchase.checkout.block.render")).not.toContain("EXT-CMP-18");
  });

  it("flags a field with no label and a form with two submit buttons", () => {
    expect(ruleIds('<s-text-field name="note"></s-text-field>', "purchase.checkout.block.render")).toContain("EXT-FRM-01");
    expect(ruleIds('<s-text-field label="Delivery note" name="note"></s-text-field>', "purchase.checkout.block.render")).not.toContain("EXT-FRM-01");
    const two = '<s-form><s-button type="submit">Save</s-button><s-button type="submit">Save and close</s-button></s-form>';
    const one = '<s-form><s-button type="submit">Save</s-button><s-button type="button">Cancel</s-button></s-form>';

    expect(ruleIds(two, "customer-account.page.render")).toContain("EXT-FRM-06");
    expect(ruleIds(one, "customer-account.page.render")).not.toContain("EXT-FRM-06");
  });

  it("flags a spinner with no name and allows an accessibility label", () => {
    expect(ruleIds("<s-spinner></s-spinner>", "purchase.checkout.block.render")).toContain("EXT-FDB-01");
    expect(ruleIds('<s-spinner accessibilityLabel="Loading points"></s-spinner>', "purchase.checkout.block.render")).not.toContain("EXT-FDB-01");
  });

  it("flags buyerJourney.intercept and ignores the name in a comment", () => {
    expect(ruleIds("buyerJourney.intercept(() => {});", "purchase.checkout.block.render")).toContain("EXT-BLK-02");
    expect(ruleIds("// buyerJourney.intercept is deprecated\nconst ready = true;", "purchase.checkout.block.render")).not.toContain("EXT-BLK-02");
  });

  it("flags buyer text written in the file and HTML in a locale value", () => {
    expect(ruleIds("<s-button>Save note</s-button>", "purchase.checkout.block.render")).toContain("EXT-CPY-01");
    expect(ruleIds('<s-button>{translate("saveNote")}</s-button>', "purchase.checkout.block.render")).not.toContain("EXT-CPY-01");
    expect(ruleIds('{ "save": "Save <b>note</b>" }', "purchase.checkout.block.render")).toContain("EXT-CPY-01");
    expect(ruleIds('{ "saveNote": "Save note" }', "purchase.checkout.block.render")).not.toContain("EXT-CPY-01");
  });

  it("flags a scroll box and an icon-only clickable with no accessible name", () => {
    expect(ruleIds('<s-scroll-box maxBlockSize="200px">Rows</s-scroll-box>', "purchase.checkout.block.render")).toContain("EXT-ACC-01");
    expect(ruleIds('<s-scroll-box accessibilityLabel="Past orders">Rows</s-scroll-box>', "purchase.checkout.block.render")).not.toContain("EXT-ACC-01");
    expect(ruleIds('<s-clickable><s-icon type="info"></s-icon></s-clickable>', "purchase.checkout.block.render")).toContain("EXT-ACC-02");
    expect(ruleIds('<s-clickable accessibilityLabel="Shipping details"><s-icon type="info"></s-icon></s-clickable>', "purchase.checkout.block.render")).not.toContain("EXT-ACC-02");
  });

  it("requires s-page at the root of a full page and allows a fragment whose only element is s-page", () => {
    expect(ruleIds("export default function () { return <s-stack><s-text>Subscriptions</s-text></s-stack>; }", "customer-account.page.render")).toContain("CAC-PAG-01");
    expect(ruleIds('export default function () { return <s-page heading="Subscriptions"><s-text>Active plans</s-text></s-page>; }', "customer-account.page.render")).not.toContain("CAC-PAG-01");
    expect(ruleIds("export default function () { return <><s-page heading=\"Plans\"></s-page></>; }", "customer-account.order.page.render")).not.toContain("CAC-PAG-01");
    expect(ruleIds("export default function () { return null; }", "customer-account.page.render")).not.toContain("CAC-PAG-01");
  });
});
