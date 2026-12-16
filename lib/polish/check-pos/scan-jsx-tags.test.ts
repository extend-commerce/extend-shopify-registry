import { describe, expect, it } from "vitest";

import { findAttribute, readAttributeString, scanJsxTags } from "./scan-jsx-tags";

const TEMPLATE_SHAPED_CODE = [
  'import "@shopify/ui-extensions/preact";',
  'import { render } from "preact";',
  "",
  "export default async () => {",
  "  render(<Extension />, document.body);",
  "};",
  "",
  "function Extension() {",
  "  const label = `${shopify.i18n.translate('title')} (${items.length})`;",
  "  return (",
  '    <s-page heading={shopify.i18n.translate("title")}>',
  '      <s-button slot="secondary-actions" onClick={() => shopify.toast.show(`Saved ${name}`)}>Save</s-button>',
  "      {/* a comment with <s-fake /> inside */}",
  "      <s-stack gap=\"base\">",
  "        {items.map((item) => (",
  "          <s-text key={item.id}>Don't panic, {item.name}</s-text>",
  "        ))}",
  "        {isLoading ? <s-text>Loading</s-text> : <s-divider />}",
  "      </s-stack>",
  "    </s-page>",
  "  );",
  "}",
].join("\n");

function names(source: string): string[] {
  return scanJsxTags(source).map((tag) => tag.name);
}

describe("scanJsxTags", () => {
  it("lists every opening tag of template-shaped code in source order", () => {
    expect(names(TEMPLATE_SHAPED_CODE)).toEqual([
      "Extension",
      "s-page",
      "s-button",
      "s-stack",
      "s-text",
      "s-text",
      "s-divider",
    ]);
  });

  it("gives each tag its parent and children, and marks tags written inside an expression", () => {
    const tags = scanJsxTags(TEMPLATE_SHAPED_CODE);
    const stack = tags.find((tag) => tag.name === "s-stack");
    const mappedText = tags.find((tag) => tag.name === "s-text");
    const divider = tags.find((tag) => tag.name === "s-divider");

    expect(stack?.parent?.name).toBe("s-page");
    expect(stack?.children.map((child) => child.name)).toEqual(["s-text", "s-text", "s-divider"]);
    expect(mappedText?.isInExpression).toBe(true);
    expect(divider?.isInExpression).toBe(true);
    expect(stack?.isInExpression).toBe(false);
  });

  it("reads attribute names with their raw value text, and notes a valueless attribute", () => {
    const [tag] = scanJsxTags('<s-button variant="primary" disabled onClick={() => go({ a: 1 })} label=\'x\' />');

    expect(tag.attributes.map((attribute) => [attribute.name, attribute.valueText])).toEqual([
      ["variant", '"primary"'],
      ["disabled", null],
      ["onClick", "{() => go({ a: 1 })}"],
      ["label", "'x'"],
    ]);
    expect(tag.isSelfClosing).toBe(true);
  });

  it("reads the offset of a tag and of an attribute", () => {
    const source = 'const a = <s-box padding="base" />;';
    const [tag] = scanJsxTags(source);

    expect(source.slice(tag.offset, tag.offset + 6)).toBe("<s-box");
    expect(source.slice(tag.attributes[0].offset, tag.attributes[0].offset + 7)).toBe("padding");
  });

  it("collects the text written directly in a tag, not text of its children or expressions", () => {
    const [outer, inner] = scanJsxTags("<s-text>Hello <s-badge>New</s-badge> {name} there</s-text>");

    expect(outer.text).toBe("Hello there");
    expect(outer.textParts.map((part) => part.text)).toEqual(["Hello", "there"]);
    expect(inner.text).toBe("New");
  });

  it("notes an expression written directly between the tags, and not one inside a child or an attribute", () => {
    const [withExpression, withText, withChild, withAttribute] = [
      '<s-link>{translate("edit")}</s-link>',
      "<s-link>Edit</s-link>",
      "<s-link><s-text>{name}</s-text></s-link>",
      "<s-link onClick={() => save()} />",
    ].map((source) => scanJsxTags(source)[0]);

    expect([withExpression, withText, withChild, withAttribute].map((tag) => tag.hasExpressionChild)).toEqual([true, false, false, false]);
  });

  it("gives the offset of each text part", () => {
    const source = "<s-text>\n  Hello\n</s-text>";
    const [tag] = scanJsxTags(source);

    expect(source.slice(tag.textParts[0].offset, tag.textParts[0].offset + 5)).toBe("Hello");
  });

  it("reads fragments as tags with an empty name", () => {
    const tags = scanJsxTags("return <><s-tile /><s-tile /></>;");

    expect(tags.map((tag) => tag.name)).toEqual(["", "s-tile", "s-tile"]);
    expect(tags[1].parent).toBe(tags[0]);
  });

  it("notes spread props", () => {
    const [tag] = scanJsxTags("<s-modal {...props} />");

    expect(tag.hasSpread).toBe(true);
  });

  it("does not read a comparison, a generic or a comment as a tag", () => {
    const source = [
      "const isSmall = a < b;",
      "const [state] = useState<string | null>(null);",
      "if (count<limit) {}",
      "// <s-fake />",
      "/* <s-fake /> */",
      'const text = "<s-fake />";',
      "const template = `<s-fake />`;",
    ].join("\n");

    expect(scanJsxTags(source)).toEqual([]);
  });

  it("finds a tag after return, an arrow, a ternary and an and", () => {
    const source = "const a = () => <s-a />; const b = x ? <s-b /> : <s-c />; const d = x && <s-d />;";

    expect(names(source)).toEqual(["s-a", "s-b", "s-c", "s-d"]);
  });

  it("finds a tag inside a template literal expression", () => {
    expect(names("const a = `${<s-a />}`;")).toEqual(["s-a"]);
  });

  it("gives up on a tag it cannot read and goes on", () => {
    expect(names("const f = <T,>(value: T) => value; const a = <s-a />;")).toEqual(["s-a"]);
  });

  it("stops at a brace that never closes, without hanging", () => {
    const source = `${"<s-a {".repeat(5000)}`;

    expect(() => scanJsxTags(source)).not.toThrow();
  });

  it("does not overflow the stack on deep nesting", () => {
    const source = `${"<s-a>".repeat(20000)}${"</s-a>".repeat(20000)}`;

    expect(scanJsxTags(source).length).toBeLessThanOrEqual(200);
  });
});

describe("readAttributeString", () => {
  const [tag] = scanJsxTags(
    '<s-modal heading="Edit customer" id={"a"} label={`b`} details={`c ${d}`} error={message} disabled />',
  );

  it.each([
    ["heading", "Edit customer"],
    ["id", "a"],
    ["label", "b"],
  ])("reads the plain string of %s", (name, expected) => {
    expect(readAttributeString(tag, name)).toBe(expected);
  });

  it.each(["details", "error", "disabled", "missing"])("returns null for %s", (name) => {
    expect(readAttributeString(tag, name)).toBeNull();
  });

  it("finds an attribute by name", () => {
    expect(findAttribute(tag, "disabled")?.valueText).toBeNull();
    expect(findAttribute(tag, "missing")).toBeUndefined();
  });
});
