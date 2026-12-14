import { findReactImports } from "../check-jsx/find-react-imports";
import { isHtmlElement, STYLE_ATTRIBUTES } from "../check-jsx/markup";
import { type ScriptScan } from "../check-design/scan-script";
import { readAttributeString, type JsxTag } from "../check-jsx/scan-jsx-tags";
import { findExtensionTarget, type ExtensionTarget } from "./read-extension-targets";

export type ExtensionRawFlag = {
  ruleId: string;
  offset: number;
  found: string;
  message: string;
  fixHint: string;
};

const LETTER = /\p{L}/u;
const HTML_TAG = /<\/?[a-z][^>]*>/i;
const BARE_LABELS = new Set(["ok", "submit", "yes", "click here"]);
const FIELD_TAGS = new Set([
  "s-text-field",
  "s-text-area",
  "s-email-field",
  "s-number-field",
  "s-phone-field",
  "s-password-field",
  "s-money-field",
  "s-url-field",
  "s-date-field",
  "s-select",
  "s-checkbox",
  "s-switch",
]);
const TEXT_ATTRIBUTES = ["heading", "label", "placeholder", "error", "accessibilityLabel"];
const ADDRESS_TARGETS = new Set(["purchase.address-autocomplete.suggest", "purchase.address-autocomplete.format-suggestion"]);

function flag(ruleId: string, offset: number, found: string, message: string, fixHint: string): ExtensionRawFlag {
  return { ruleId, offset, found, message, fixHint };
}

function hasAncestor(tag: JsxTag, name: string): boolean {
  let parent = tag.parent;
  while (parent) {
    if (parent.name === name) return true;
    parent = parent.parent;
  }
  return false;
}

function nearestForm(tag: JsxTag): JsxTag | null {
  let parent = tag.parent;
  while (parent) {
    if (parent.name === "s-form") return parent;
    parent = parent.parent;
  }
  return null;
}

function attributePresent(tag: JsxTag, name: string): boolean {
  return tag.attributes.some((attribute) => attribute.name === name);
}

function literalText(tag: JsxTag): string {
  return tag.textParts.map((part) => part.text).join(" ").trim();
}

export function checkExtensionRules(input: {
  source: string;
  script: ScriptScan;
  tags: JsxTag[];
  targetName: string | undefined;
}): ExtensionRawFlag[] {
  const target = input.targetName === undefined ? undefined : findExtensionTarget(input.targetName);
  return [
    ...checkAnnouncement(input.tags, target),
    ...checkAddressTargets(input.tags, target),
    ...checkMarkup(input.tags),
    ...checkPreact(input.script),
    ...checkButtonLabels(input.tags),
    ...checkAsyncButton(input.source, input.tags),
    ...checkNested(input.tags, "s-clickable", ["s-button", "s-link", "s-clickable"], "EXT-CMP-06", "Do not put a button or a link inside s-clickable."),
    ...checkNested(input.tags, "s-modal", ["s-modal"], "EXT-CMP-07", "Do not open a modal from inside a modal."),
    ...checkNested(input.tags, "s-scroll-box", ["s-scroll-box"], "EXT-CMP-08", "Do not put a scroll box inside a scroll box."),
    ...checkTooltip(input.tags),
    ...checkImageAlt(input.tags),
    ...checkFieldLabel(input.tags),
    ...checkOneSubmit(input.tags),
    ...checkSpinner(input.tags),
    ...checkIntercept(input.script),
    ...checkLiteralText(input.tags),
    ...checkLocaleHtml(input.source),
    ...checkScrollBox(input.tags),
    ...checkClickableName(input.tags),
    ...checkPageRoot(input.tags, target),
  ];
}

function checkAnnouncement(tags: JsxTag[], target: ExtensionTarget | undefined): ExtensionRawFlag[] {
  if (!target || target.surface !== "checkout" || target.name === "purchase.thank-you.announcement.render") return [];
  return tags
    .filter((tag) => tag.name === "s-announcement")
    .map((tag) =>
      flag("EXT-TGT-01", tag.offset, "<s-announcement>", "s-announcement is only allowed on purchase.thank-you.announcement.render.", "Move the announcement to that target, or use s-banner."),
    );
}

function checkAddressTargets(tags: JsxTag[], target: ExtensionTarget | undefined): ExtensionRawFlag[] {
  if (!target || !ADDRESS_TARGETS.has(target.name)) return [];
  return tags
    .filter((tag) => tag.name.startsWith("s-"))
    .map((tag) =>
      flag("EXT-TGT-02", tag.offset, `<${tag.name}>`, "An address autocomplete target returns suggestion data and renders no component.", "Return the suggestion object and delete the tag."),
    );
}

function checkMarkup(tags: JsxTag[]): ExtensionRawFlag[] {
  return tags.flatMap((tag) => {
    if (tag.name === "style" || isHtmlElement(tag.name)) {
      return [flag("EXT-TGT-13", tag.offset, `<${tag.name}>`, "Render only s-* elements. The page draws the merchant's brand.", "Replace it with an s-* component.")];
    }
    return tag.attributes
      .filter((attribute) => (STYLE_ATTRIBUTES as readonly string[]).includes(attribute.name))
      .map((attribute) =>
        flag("EXT-TGT-13", attribute.offset, attribute.name, `The ${attribute.name} attribute cannot restyle an s-* component.`, "Remove it. Layout comes from component properties."),
      );
  });
}

function checkPreact(script: ScriptScan): ExtensionRawFlag[] {
  const found = findReactImports(script);
  const importFlags = found.imports.map((hit) =>
    flag("EXT-PRE-01", hit.offset, `import from "${hit.moduleName}"`, `"${hit.moduleName}" is the old React style.`, "Import from preact, and use s-* components."),
  );
  const callFlags = found.calls.map((hit) =>
    flag("EXT-PRE-01", hit.offset, "reactExtension(", "reactExtension is the old React style.", "Export a Preact function. Do not call reactExtension."),
  );
  return [...importFlags, ...callFlags];
}

function checkButtonLabels(tags: JsxTag[]): ExtensionRawFlag[] {
  return tags
    .filter((tag) => tag.name === "s-button")
    .flatMap((tag) => {
      const label = readAttributeString(tag, "accessibilityLabel") ?? literalText(tag);
      if (!BARE_LABELS.has(label.toLowerCase())) return [];
      return [flag("EXT-CMP-02", tag.offset, label, "Button text names the action. OK, Submit, Yes and Click here do not.", "Name the action, for example Save note.")];
    });
}

function checkAsyncButton(source: string, tags: JsxTag[]): ExtensionRawFlag[] {
  return tags
    .filter((tag) => tag.name === "s-button" && !attributePresent(tag, "loading"))
    .flatMap((tag) => {
      const handler = tag.attributes.find((attribute) => attribute.name === "onClick");
      if (!handler?.valueText) return [];
      const inlineAsync = /=\{\s*async\b/.test(`=${handler.valueText}`);
      const named = handler.valueText.match(/^=\{\s*([A-Za-z_$][\w$]*)\s*\}$/)?.[1];
      const namedAsync = named !== undefined && new RegExp(`(?:async\\s+function\\s+${named}\\b|\\b${named}\\s*=\\s*async\\b)`).test(source);
      if (!inlineAsync && !namedAsync) return [];
      return [flag("EXT-CMP-03", handler.offset, "onClick", "A button whose handler does async work sets loading while that work runs.", "Set loading while the handler is running.")];
    });
}

function checkNested(tags: JsxTag[], ancestor: string, names: string[], ruleId: string, message: string): ExtensionRawFlag[] {
  return tags
    .filter((tag) => names.includes(tag.name) && hasAncestor(tag, ancestor))
    .map((tag) => flag(ruleId, tag.offset, `<${tag.name}>`, message, "Move it out so the two controls are not nested."));
}

function checkTooltip(tags: JsxTag[]): ExtensionRawFlag[] {
  const tooltipIds = new Set(tags.filter((tag) => tag.name === "s-tooltip").flatMap((tag) => readAttributeString(tag, "id") ?? []));
  const interest = new Set(tags.flatMap((tag) => readAttributeString(tag, "interestFor") ?? []));
  const orphanTooltips = tags
    .filter((tag) => tag.name === "s-tooltip")
    .flatMap((tag) => {
      const id = readAttributeString(tag, "id");
      if (id !== null && interest.has(id)) return [];
      return [flag("EXT-CMP-12", tag.offset, id === null ? "<s-tooltip>" : `id="${id}"`, "Tie a tooltip to its trigger with interestFor and a matching id.", "Set interestFor on the trigger to this id.")];
    });
  const orphanTriggers = tags.flatMap((tag) => {
    const value = readAttributeString(tag, "interestFor");
    if (value === null || tooltipIds.has(value)) return [];
    return [flag("EXT-CMP-12", tag.offset, `interestFor="${value}"`, "interestFor names a tooltip id that is not in this file.", "Add an s-tooltip with that id, or fix the name.")];
  });
  return [...orphanTooltips, ...orphanTriggers];
}

function checkImageAlt(tags: JsxTag[]): ExtensionRawFlag[] {
  return tags
    .filter((tag) => (tag.name === "s-image" || tag.name === "s-product-thumbnail") && !attributePresent(tag, "alt") && !tag.hasSpread)
    .map((tag) => flag("EXT-CMP-18", tag.offset, `<${tag.name}>`, "An image has alt text that says what the image is for.", "Add alt. Use s-icon for a decorative mark."));
}

function checkFieldLabel(tags: JsxTag[]): ExtensionRawFlag[] {
  return tags
    .filter((tag) => FIELD_TAGS.has(tag.name) && !attributePresent(tag, "label") && !attributePresent(tag, "accessibilityLabel") && !tag.hasSpread)
    .map((tag) => flag("EXT-FRM-01", tag.offset, `<${tag.name}>`, "Every field has a visible label, or a label kept for assistive tech.", "Add label, or labelAccessibilityVisibility with an accessible name."));
}

function checkOneSubmit(tags: JsxTag[]): ExtensionRawFlag[] {
  return tags
    .filter((tag) => tag.name === "s-form")
    .flatMap((form) => {
      const submits = tags.filter(
        (tag) => tag.name === "s-button" && nearestForm(tag) === form && readAttributeString(tag, "type") === "submit",
      );
      if (submits.length < 2) return [];
      return submits.slice(1).map((tag) => flag("EXT-FRM-06", tag.offset, "<s-button>", "A form has one submit button.", "Keep one type=\"submit\". Make the other type=\"button\"."));
    });
}

function checkSpinner(tags: JsxTag[]): ExtensionRawFlag[] {
  return tags
    .filter((tag) => tag.name === "s-spinner" && !attributePresent(tag, "accessibilityLabel") && !tag.hasSpread)
    .flatMap((tag) => {
      const siblingText = tag.parent?.children.some((child) => child.name === "s-text") ?? false;
      if (siblingText) return [];
      return [flag("EXT-FDB-01", tag.offset, "<s-spinner>", "A spinner has an accessibilityLabel, or text beside it that names the wait.", "Add accessibilityLabel, or put an s-text next to the spinner. A button uses loading.")];
    });
}

function checkIntercept(script: ScriptScan): ExtensionRawFlag[] {
  return [...script.code.matchAll(/\b(?:buyerJourney\.intercept|useBuyerJourneyIntercept)\b/g)].map((match) =>
    flag("EXT-BLK-02", match.index, match[0], "Do not call buyerJourney.intercept or useBuyerJourneyIntercept.", "Use a cart and checkout validation function."),
  );
}

function checkLiteralText(tags: JsxTag[]): ExtensionRawFlag[] {
  return tags.flatMap((tag) => {
    const textFlags = tag.textParts
      .filter((part) => LETTER.test(part.text))
      .map((part) => flag("EXT-CPY-01", part.offset, part.text, "Text a buyer can read comes from a locale file through translate.", "Write shopify.i18n.translate(\"key\") and put the words in the locale file."));
    const attributeFlags = tag.attributes
      .filter((attribute) => TEXT_ATTRIBUTES.includes(attribute.name))
      .flatMap((attribute) => {
        const value = readAttributeString(tag, attribute.name);
        return value !== null && LETTER.test(value)
          ? [flag("EXT-CPY-01", attribute.offset, `${attribute.name}="${value}"`, "Text a buyer can read comes from a locale file through translate.", "Pass the translated string, not a quoted literal.")]
          : [];
      });
    return [...textFlags, ...attributeFlags];
  });
}

function checkLocaleHtml(source: string): ExtensionRawFlag[] {
  const trimmed = source.trim();
  if (!trimmed.startsWith("{")) return [];
  try {
    const parsed: unknown = JSON.parse(trimmed);
    return findHtmlValues(parsed, 0);
  } catch {
    return [];
  }
}

function findHtmlValues(value: unknown, offset: number): ExtensionRawFlag[] {
  if (typeof value === "string" && HTML_TAG.test(value)) {
    return [flag("EXT-CPY-01", offset, value, "A locale value contains no HTML.", "Remove the tags. The component draws the emphasis.")];
  }
  if (Array.isArray(value)) return value.flatMap((item) => findHtmlValues(item, offset));
  if (value !== null && typeof value === "object") return Object.values(value).flatMap((item) => findHtmlValues(item, offset));
  return [];
}

function checkScrollBox(tags: JsxTag[]): ExtensionRawFlag[] {
  return tags
    .filter((tag) => tag.name === "s-scroll-box" && !attributePresent(tag, "accessibilityLabel") && !tag.hasSpread)
    .map((tag) => flag("EXT-ACC-01", tag.offset, "<s-scroll-box>", "A scroll box has an accessibilityLabel that says what scrolls.", "Add accessibilityLabel, for example Past orders."));
}

function checkClickableName(tags: JsxTag[]): ExtensionRawFlag[] {
  return tags
    .filter((tag) => tag.name === "s-clickable" && !attributePresent(tag, "accessibilityLabel") && !tag.hasSpread && !tag.hasExpressionChild)
    .flatMap((tag) => {
      const elementChildren = tag.children.filter((child) => child.name !== "");
      if (elementChildren.length === 0 || elementChildren.some((child) => child.name !== "s-icon" && child.name !== "s-image")) return [];
      if (elementChildren.some((child) => child.name === "s-image" && readAttributeString(child, "alt"))) return [];
      return [flag("EXT-ACC-02", tag.offset, "<s-clickable>", "An s-clickable with no visible text has an accessibilityLabel.", "Add accessibilityLabel that names the action.")];
    });
}

function checkPageRoot(tags: JsxTag[], target: ExtensionTarget | undefined): ExtensionRawFlag[] {
  if (!target || target.kind !== "full-page") return [];
  const roots = tags.filter((tag) => tag.parent === null && !tag.isInExpression);
  if (roots.length === 0) return [];
  const pageIsRoot = roots.some((tag) => tag.name === "s-page" || (tag.name === "" && tag.children.filter((child) => child.name !== "").every((child) => child.name === "s-page") && tag.children.some((child) => child.name === "s-page")));
  if (pageIsRoot) return [];
  const root = roots.find((tag) => tag.name !== "") ?? roots[0];
  return [flag("CAC-PAG-01", root.offset, `<${root.name || "fragment"}>`, "The root of a full-page target is s-page.", "Wrap the page in s-page.")];
}
