import { describe, expect, it } from "vitest";

import { readBuiltRulesMarkdown } from "../built-registry";
import { COPY_CHECKS } from "../copy-check/copy-checks";
import { filterRulesBySurface } from "../rules/filter-rules-by-surface";
import { parseRulesMarkdown } from "../rules/parse-rules";
import { checkPosDesign } from "./check-pos-design";
import { POS_CHECKS } from "./pos-checks";

type Place = { ruleId: string; line: number; column: number };

const MODAL = "pos.home.modal.render";
const BLOCK = "pos.customer-details.block.render";

function flagsFor(ruleId: string, code: string, target?: string): Place[] {
  return checkPosDesign({ code, target })
    .flags.filter((flag) => flag.ruleId === ruleId)
    .map(({ line, column }) => ({ ruleId, line, column }));
}

function countFor(ruleId: string, code: string, target?: string): number {
  return flagsFor(ruleId, code, target).length;
}

describe("the POS components and forms rules", () => {
  const componentRules = parseRulesMarkdown(readBuiltRulesMarkdown("pos components"), "pos components").rules;
  const formRules = parseRulesMarkdown(readBuiltRulesMarkdown("forms"), "forms").rules;
  const posFormRules = filterRulesBySurface(formRules, "pos");

  it("number 55 in the components file and 15 in the forms file, with no repeated ID", () => {
    expect(componentRules).toHaveLength(55);
    expect(posFormRules).toHaveLength(15);
    expect(new Set([...componentRules, ...posFormRules].map((rule) => rule.id)).size).toBe(70);
  });

  it("cover the prefixes and numbers the spec lists", () => {
    const expected = [
      ...Array.from({ length: 11 }, (_, index) => `POS-ACT-${String(index + 1).padStart(2, "0")}`),
      ...Array.from({ length: 16 }, (_, index) => `POS-BLK-${String(index + 1).padStart(2, "0")}`),
      ...Array.from({ length: 13 }, (_, index) => `POS-LST-${String(index + 1).padStart(2, "0")}`),
      ...Array.from({ length: 10 }, (_, index) => `POS-VIS-${String(index + 1).padStart(2, "0")}`),
      ...Array.from({ length: 5 }, (_, index) => `POS-ACC-${String(index + 1).padStart(2, "0")}`),
    ];

    expect(componentRules.map((rule) => rule.id)).toEqual(expected);
    expect(posFormRules.map((rule) => rule.id)).toEqual(Array.from({ length: 15 }, (_, index) => `POS-FRM-${String(index + 1).padStart(2, "0")}`));
  });

  it("list the pos surface and only that surface", () => {
    for (const rule of [...componentRules, ...posFormRules]) expect(rule.surfaces, rule.id).toEqual(["pos"]);
  });

  it("leave the admin forms rules as they were, all 15 of them", () => {
    const adminFormRules = filterRulesBySurface(formRules, "admin");

    expect(adminFormRules).toHaveLength(15);
    expect(adminFormRules.every((rule) => rule.id.startsWith("FRM-"))).toBe(true);
  });

  it("have a check for every lint rule, so a new lint rule cannot go unchecked", () => {
    const checkedRuleIds = new Set([...POS_CHECKS.map((check) => check.ruleId), ...Object.keys(COPY_CHECKS)]);
    const uncheckedRuleIds = [...componentRules, ...posFormRules]
      .filter((rule) => rule.check === "lint")
      .map((rule) => rule.id)
      .filter((id) => !checkedRuleIds.has(id));

    expect(uncheckedRuleIds).toEqual([]);
  });

  it("are lint rules exactly where the spec says a script checks them", () => {
    const lintRuleIds = [...componentRules, ...posFormRules].filter((rule) => rule.check === "lint").map((rule) => rule.id);

    expect(lintRuleIds).toEqual([
      "POS-ACT-01", "POS-ACT-04", "POS-ACT-05", "POS-ACT-08", "POS-BLK-02", "POS-BLK-15", "POS-VIS-03", "POS-VIS-05",
      "POS-ACC-01", "POS-ACC-02", "POS-ACC-03", "POS-FRM-09", "POS-FRM-14",
    ]);
  });

  it("write the lint rules the spec leaves as review as review", () => {
    for (const ruleId of ["POS-LST-02", "POS-LST-03", "POS-LST-05", "POS-LST-06", "POS-LST-09", "POS-FRM-06", "POS-FRM-07"]) {
      const rule = [...componentRules, ...posFormRules].find((candidate) => candidate.id === ruleId);
      expect(rule?.check, ruleId).toBe("review");
    }
  });

  it("keep the wording of POS-ACT-01", () => {
    expect(componentRules[0].text).toBe('Name the action on a button, for example "Save customer" or "Process payment". Never use "OK" or "Submit" alone.');
  });
});

describe("POS-ACT-04: a button that starts async work needs loading", () => {
  it.each([
    ["an inline async arrow", "<s-button onClick={async () => { await save(); }}>Save</s-button>"],
    ["an inline async function", "<s-button onClick={async function () { await save(); }}>Save</s-button>"],
    ["a function declared async", "async function save() {}\nconst view = <s-button onClick={save}>Save</s-button>;"],
    ["a constant assigned an async arrow", "const save = async () => {};\nconst view = <s-button onClick={save}>Save</s-button>;"],
    ["a callback wrapped around an async arrow", "const save = useCallback(async () => {}, []);\nconst view = <s-button onClick={save}>Save</s-button>;"],
    ["an inline function that calls an async function", "async function save(id) {}\nconst view = <s-button onClick={() => save(1)}>Save</s-button>;"],
  ])("flags %s", (_name, code) => {
    expect(countFor("POS-ACT-04", code)).toBe(1);
  });

  it("flags the button at its line and column", () => {
    expect(flagsFor("POS-ACT-04", "<s-page>\n  <s-button onClick={async () => {}}>Save</s-button>\n</s-page>")).toEqual([
      { ruleId: "POS-ACT-04", line: 2, column: 3 },
    ]);
  });

  it.each([
    ["a loading attribute", "<s-button loading={isSaving} onClick={async () => {}}>Save</s-button>"],
    ["a loading attribute with no value", "<s-button loading onClick={async () => {}}>Save</s-button>"],
    ["a handler that is not async", "<s-button onClick={() => shopify.action.presentModal()}>Open</s-button>"],
    ["the name of a function that is not async", "function open() {}\nconst view = <s-button onClick={open}>Open</s-button>;"],
    ["a name that is not declared in the file", "<s-button onClick={save}>Save</s-button>"],
    ["an inline function that calls a function that is not async", "function open() {}\nconst view = <s-button onClick={() => open()}>Open</s-button>;"],
    ["spread props, which might hold loading", "<s-button {...props} onClick={async () => {}}>Save</s-button>"],
    ["a string handler", '<s-button onClick="save">Save</s-button>'],
    ["an s-clickable, which has no loading", "<s-clickable onClick={async () => {}}>Save</s-clickable>"],
  ])("passes %s", (_name, code) => {
    expect(countFor("POS-ACT-04", code)).toBe(0);
  });
});

describe("POS-ACT-05: a button holds text only", () => {
  it("flags a component inside a button, at the component", () => {
    expect(flagsFor("POS-ACT-05", '<s-button>\n  <s-icon type="plus" />Add\n</s-button>')).toEqual([{ ruleId: "POS-ACT-05", line: 2, column: 3 }]);
  });

  it("flags each component, also one inside an expression", () => {
    expect(countFor("POS-ACT-05", "<s-button><s-icon />{isNew && <s-badge />}</s-button>")).toBe(2);
  });

  it.each([
    ["text", "<s-button>Add</s-button>"],
    ["a translate call", '<s-button>{shopify.i18n.translate("add")}</s-button>'],
    ["an s-clickable with an icon", '<s-clickable><s-icon type="plus" /></s-clickable>'],
    ["a button next to an icon", '<s-stack><s-icon type="plus" /><s-button>Add</s-button></s-stack>'],
  ])("passes %s", (_name, code) => {
    expect(countFor("POS-ACT-05", code)).toBe(0);
  });
});

describe("POS-ACT-08: a modal is opened with commandFor", () => {
  it("flags a modal that nothing opens, at the modal", () => {
    expect(flagsFor("POS-ACT-08", '<>\n  <s-button>Open</s-button>\n  <s-modal id="confirm" heading="a" />\n</>')).toEqual([
      { ruleId: "POS-ACT-08", line: 3, column: 3 },
    ]);
  });

  it("flags a modal when the buttons name another id", () => {
    expect(countFor("POS-ACT-08", '<><s-button commandFor="other">Open</s-button><s-modal id="confirm" heading="a" /></>')).toBe(1);
  });

  it.each([
    ["a button", '<s-button command="--show" commandFor="confirm">Open</s-button>'],
    ["a clickable", '<s-clickable command="--show" commandFor="confirm">Open</s-clickable>'],
    ["a link", '<s-link command="--show" commandFor="confirm">Open</s-link>'],
  ])("passes a modal that %s opens", (_name, opener) => {
    expect(countFor("POS-ACT-08", `<>${opener}<s-modal id="confirm" heading="a" /></>`)).toBe(0);
  });

  it.each([
    ["a modal with no id", '<><s-button>Open</s-button><s-modal heading="a" /></>'],
    ["a modal with an id from a variable", '<><s-button>Open</s-button><s-modal id={modalId} heading="a" /></>'],
    ["a commandFor from a variable, which might name the modal", '<><s-button commandFor={modalId}>Open</s-button><s-modal id="confirm" heading="a" /></>'],
    ["spread props on a button", '<><s-button {...props}>Open</s-button><s-modal id="confirm" heading="a" /></>'],
  ])("stays silent for %s", (_name, code) => {
    expect(countFor("POS-ACT-08", code)).toBe(0);
  });
});

describe("POS-BLK-02: one secondary action in a block", () => {
  it("flags the second element in the slot, at that element", () => {
    const code = '<s-pos-block>\n  <s-button slot="secondary-actions">A</s-button>\n  <s-button slot="secondary-actions">B</s-button>\n</s-pos-block>';

    expect(flagsFor("POS-BLK-02", code, BLOCK)).toEqual([{ ruleId: "POS-BLK-02", line: 3, column: 3 }]);
  });

  it.each([
    ["one element in the slot", '<s-pos-block><s-button slot="secondary-actions">A</s-button><s-button>B</s-button></s-pos-block>'],
    ["two alternatives", '<s-pos-block>{ready ? <s-button slot="secondary-actions">A</s-button> : <s-button slot="secondary-actions">B</s-button>}</s-pos-block>'],
    ["two elements in the slot of another tag", '<s-section><s-button slot="secondary-actions">A</s-button><s-button slot="secondary-actions">B</s-button></s-section>'],
  ])("passes %s", (_name, code) => {
    expect(countFor("POS-BLK-02", code)).toBe(0);
  });
});

describe("POS-BLK-15: no icon or badge inside text", () => {
  it.each([
    ["an icon", '<s-text><s-icon type="check" /> Paid</s-text>'],
    ["a badge", "<s-text><s-badge>New</s-badge></s-text>"],
    ["an icon nested deeper", '<s-text><s-box><s-icon type="check" /></s-box></s-text>'],
  ])("flags %s inside s-text", (_name, code) => {
    expect(countFor("POS-BLK-15", code)).toBe(1);
  });

  it("flags the icon at its line and column", () => {
    expect(flagsFor("POS-BLK-15", '<s-text>\n  <s-icon type="check" />\n</s-text>')).toEqual([{ ruleId: "POS-BLK-15", line: 2, column: 3 }]);
  });

  it.each([
    ["an icon beside text in an inline stack", '<s-stack direction="inline" alignItems="center"><s-icon type="check" /><s-text>Paid</s-text></s-stack>'],
    ["a badge on its own", "<s-badge>New</s-badge>"],
    ["an s-text with an s-text inside", "<s-text><s-text>a</s-text></s-text>"],
  ])("passes %s", (_name, code) => {
    expect(countFor("POS-BLK-15", code)).toBe(0);
  });
});

describe("POS-FRM-09: a time value is HH:mm:ss", () => {
  it.each([
    ["a value with no seconds", '<s-time-field value="09:00" />'],
    ["a value with no leading zero", '<s-time-field value="9:00:00" />'],
    ["a value past 23 hours", '<s-time-picker value="24:00:00" />'],
    ["a 12-hour value", '<s-time-picker value="9:00 AM" />'],
    ["a default value that is wrong", '<s-time-field defaultValue="0900" />'],
    ["a value in braces", '<s-time-field value={"09:00"} />'],
  ])("flags %s", (_name, code) => {
    expect(countFor("POS-FRM-09", code)).toBe(1);
  });

  it("flags the attribute at its line and column", () => {
    expect(flagsFor("POS-FRM-09", '<s-time-field\n  label="a"\n  value="9:00"\n/>')).toEqual([{ ruleId: "POS-FRM-09", line: 3, column: 3 }]);
  });

  it.each([
    ["a full time", '<s-time-field value="09:05:00" />'],
    ["the last second of the day", '<s-time-picker value="23:59:59" />'],
    ["an empty value, which means no time", '<s-time-field value="" />'],
    ["a value from a variable", "<s-time-field value={time} />"],
    ["a wrong-looking value on another tag", '<s-text-field value="9:00" />'],
  ])("passes %s", (_name, code) => {
    expect(countFor("POS-FRM-09", code)).toBe(0);
  });
});

describe("POS-FRM-14: one text-only action in a text field's accessory slot", () => {
  it("flags the second element in the slot, at that element", () => {
    const code = '<s-text-field>\n  <s-button slot="accessory">A</s-button>\n  <s-button slot="accessory">B</s-button>\n</s-text-field>';

    expect(flagsFor("POS-FRM-14", code)).toEqual([{ ruleId: "POS-FRM-14", line: 3, column: 3 }]);
  });

  it.each([
    ["an icon", '<s-text-field><s-icon slot="accessory" type="info" /></s-text-field>'],
    ["a badge", '<s-text-field><s-badge slot="accessory">New</s-badge></s-text-field>'],
    ["a button with a component inside", '<s-text-field><s-button slot="accessory"><s-icon /></s-button></s-text-field>'],
    ["a clickable with a component inside", '<s-text-field><s-clickable slot="accessory"><s-icon /></s-clickable></s-text-field>'],
  ])("flags %s in the slot", (_name, code) => {
    expect(countFor("POS-FRM-14", code)).toBe(1);
  });

  it.each([
    ["one text-only button", '<s-text-field><s-button slot="accessory">Scan</s-button></s-text-field>'],
    ["one text-only clickable", '<s-text-field><s-clickable slot="accessory">Scan</s-clickable></s-text-field>'],
    ["a button with a translate call", '<s-text-field><s-button slot="accessory">{translate("scan")}</s-button></s-text-field>'],
    ["no accessory", '<s-text-field label="a" />'],
    ["two alternatives", '<s-text-field>{a ? <s-button slot="accessory">A</s-button> : <s-button slot="accessory">B</s-button>}</s-text-field>'],
    ["an icon in the slot of another field", '<s-number-field><s-icon slot="accessory" type="info" /></s-number-field>'],
  ])("passes %s", (_name, code) => {
    expect(countFor("POS-FRM-14", code)).toBe(0);
  });
});

describe("POS-VIS-03: no CSS, no HTML, no raw colours", () => {
  it.each([
    ["a class attribute", '<s-box class="card" />'],
    ["a className attribute", '<s-box className="card" />'],
    ["a style attribute", "<s-box style={{ padding: 8 }} />"],
    ["a style element", "<style>{`.a { color: red }`}</style>"],
    ["a div", "<div><s-text>a</s-text></div>"],
    ["a span", "<span>a</span>"],
    ["a hex colour in an attribute", '<s-icon color="#ff0000" />'],
    ["a short hex colour in an attribute", '<s-icon color="#fff" />'],
    ["a colour function", 'const background = "rgb(255, 0, 0)";'],
    ["a named colour as a colour value", '<s-icon color="red" />'],
  ])("flags %s", (_name, code) => {
    expect(countFor("POS-VIS-03", code)).toBeGreaterThan(0);
  });

  it("flags a div at its line and column, and its class too", () => {
    expect(flagsFor("POS-VIS-03", '<s-page>\n  <div className="a" />\n</s-page>')).toEqual([
      { ruleId: "POS-VIS-03", line: 2, column: 3 },
      { ruleId: "POS-VIS-03", line: 2, column: 8 },
    ]);
  });

  it("flags a raw colour at the colour", () => {
    expect(flagsFor("POS-VIS-03", 'const warning = "#ff8800";')).toEqual([{ ruleId: "POS-VIS-03", line: 1, column: 18 }]);
  });

  it.each([
    ["s-* components with keywords", '<s-box padding="base"><s-text tone="critical" type="strong">a</s-text></s-box>'],
    ["a component of the extension", "<Row item={item} />"],
    ["a member component", "<Rows.Item />"],
    ["a fragment", "<><s-text>a</s-text></>"],
    ["an order name", 'const name = "#1001";'],
    ["an order name in a sentence", 'const text = "Order #1001 is ready";'],
    ["a comparison that looks like a tag", "if (a < b && c > d) return null;"],
  ])("passes %s", (_name, code) => {
    expect(countFor("POS-VIS-03", code)).toBe(0);
  });

  it("flags a whole CSS file once, at the top, and runs no other check", () => {
    const { flags, skippedNote } = checkPosDesign({ code: ".a { color: #fff; }\n.b { padding: 8px; }", language: "css" });

    expect(flags).toEqual([expect.objectContaining({ ruleId: "POS-VIS-03", line: 1, column: 1 })]);
    expect(skippedNote).toBeNull();
  });

  it("reads TSX as TSX when the language is tsx", () => {
    const { flags } = checkPosDesign({ code: "<div />", language: "tsx" });

    expect(flags.map((flag) => flag.ruleId)).toContain("POS-VIS-03");
  });
});

describe("POS-VIS-05: an icon type from the POS catalog", () => {
  it.each(["search", "cart", "settings", "alert-circle", "info"])("passes the icon %s", (type) => {
    expect(countFor("POS-VIS-05", `<s-icon type="${type}" />`)).toBe(0);
  });

  it("flags a name that is not in the catalog, at the type attribute", () => {
    expect(flagsFor("POS-VIS-05", '<s-box>\n  <s-icon type="rocket-ship" />\n</s-box>')).toEqual([{ ruleId: "POS-VIS-05", line: 2, column: 11 }]);
  });

  it.each([
    ["a name from the admin icons", '<s-icon type="MenuHorizontalIcon" />'],
    ["a string in braces", '<s-icon type={"rocket-ship"} />'],
  ])("flags %s", (_name, code) => {
    expect(countFor("POS-VIS-05", code)).toBe(1);
  });

  it.each([
    ["a type from a variable", "<s-icon type={iconType} />"],
    ["an icon with no type", "<s-icon />"],
    ["a type on another tag", '<s-button type="submit">a</s-button>'],
  ])("passes %s", (_name, code) => {
    expect(countFor("POS-VIS-05", code)).toBe(0);
  });
});

describe("POS-ACC-01: a spinner says what is loading", () => {
  it("flags a spinner with no label and no text beside it, at the spinner", () => {
    expect(flagsFor("POS-ACC-01", "<s-stack>\n  <s-spinner />\n</s-stack>")).toEqual([{ ruleId: "POS-ACC-01", line: 2, column: 3 }]);
  });

  it("flags a spinner at the top of a file with no other tag", () => {
    expect(countFor("POS-ACC-01", "<s-spinner />")).toBe(1);
  });

  it.each([
    ["an accessibilityLabel", '<s-spinner accessibilityLabel="Loading customer" />'],
    ["an accessibilityLabel from a translate call", '<s-spinner accessibilityLabel={shopify.i18n.translate("loading")} />'],
    ["an s-text beside it", "<s-stack><s-spinner /><s-text>{label}</s-text></s-stack>"],
    ["an s-text beside it at the top", "<><s-spinner /><s-text>{label}</s-text></>"],
    ["spread props", "<s-spinner {...props} />"],
  ])("passes %s", (_name, code) => {
    expect(countFor("POS-ACC-01", code)).toBe(0);
  });
});

describe("POS-ACC-02: a switch has a label", () => {
  it("flags a switch with no label, at the switch", () => {
    expect(flagsFor("POS-ACC-02", '<s-stack>\n  <s-switch checked={on} accessibilityLabel="x" />\n</s-stack>')).toEqual([{ ruleId: "POS-ACC-02", line: 2, column: 3 }]);
  });

  it("flags an empty label", () => {
    expect(countFor("POS-ACC-02", '<s-switch label="" />')).toBe(1);
  });

  it.each([
    ["a label", '<s-switch label="Email receipt" />'],
    ["a label from a translate call", '<s-switch label={shopify.i18n.translate("email-receipt")} />'],
    ["spread props", "<s-switch {...props} />"],
  ])("passes %s", (_name, code) => {
    expect(countFor("POS-ACC-02", code)).toBe(0);
  });
});

describe("POS-ACC-03: a link has a name", () => {
  it.each([
    ["no content", "<s-link />"],
    ["only an icon", '<s-link><s-icon type="edit" /></s-link>'],
    ["empty tags", "<s-link></s-link>"],
  ])("flags a link with %s and no accessibilityLabel", (_name, code) => {
    expect(countFor("POS-ACC-03", code)).toBe(1);
  });

  it("flags the link at its line and column", () => {
    expect(flagsFor("POS-ACC-03", '<s-text>\n  <s-link><s-icon type="edit" /></s-link>\n</s-text>')).toEqual([{ ruleId: "POS-ACC-03", line: 2, column: 3 }]);
  });

  it.each([
    ["text", "<s-link>Edit</s-link>"],
    ["a translate call", '<s-link>{shopify.i18n.translate("edit")}</s-link>'],
    ["an icon and text", '<s-link><s-icon type="edit" />Edit</s-link>'],
    ["an icon and an accessibilityLabel", '<s-link accessibilityLabel="Edit customer"><s-icon type="edit" /></s-link>'],
    ["spread props", "<s-link {...props} />"],
  ])("passes a link with %s", (_name, code) => {
    expect(countFor("POS-ACC-03", code)).toBe(0);
  });
});

describe("the checks together", () => {
  it("find nothing in a modal page written the way the rules ask", () => {
    const code = [
      "async function save() {}",
      "const view = (",
      '  <s-page heading={shopify.i18n.translate("edit-customer")}>',
      '    <s-button slot="secondary-actions" command="--show" commandFor="confirm">{shopify.i18n.translate("delete")}</s-button>',
      "    <s-scroll-box>",
      '      <s-stack direction="inline" alignItems="center"><s-icon type="search" /><s-text>{label}</s-text></s-stack>',
      '      <s-text-field label={shopify.i18n.translate("name")}><s-button slot="accessory">{shopify.i18n.translate("scan")}</s-button></s-text-field>',
      '      <s-switch label={shopify.i18n.translate("email-receipt")} />',
      '      <s-time-field value="09:00:00" label={shopify.i18n.translate("opens")} />',
      '      <s-button variant="primary" loading={isSaving} onClick={save}>{shopify.i18n.translate("save-customer")}</s-button>',
      "    </s-scroll-box>",
      '    <s-modal id="confirm" heading={shopify.i18n.translate("delete-customer")} />',
      "  </s-page>",
      ");",
    ].join("\n");

    expect(checkPosDesign({ code, target: MODAL }).flags).toEqual([]);
  });
});
