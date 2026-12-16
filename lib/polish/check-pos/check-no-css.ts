import { readKeyBefore } from "../check-design/check-script";
import { findRawColours } from "../check-design/colours";
import { type DesignFlag } from "../check-design/design-flag";
import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";
import { type JsxTag } from "./scan-jsx-tags";

const RULE_ID = "POS-VIS-03";
const STYLE_ATTRIBUTES = ["class", "className", "style"];
const COLOUR_KEY = /colou?r|background|fill|stroke|border|shadow/i;
const NUMBERS_ONLY_HEX = /^#\d+$/;

const COLOUR_MESSAGE = "This is a raw colour value. POS colour comes from the tone and color properties of s-* components.";
const FIX_HINT = "Remove it and use component properties, such as padding on s-box, gap on s-stack and tone on s-text.";

function toFlag(offset: number, found: string, message: string): PosRawFlag {
  return { ruleId: RULE_ID, offset, found, message, fixHint: FIX_HINT };
}

// A capitalized name is a component of the extension. The scanner does not follow it, so it is not read as HTML.
function isHtmlElement(tag: JsxTag): boolean {
  return /^[a-z]/.test(tag.name) && !tag.name.startsWith("s-");
}

function findStyleFlags(tag: JsxTag): PosRawFlag[] {
  if (tag.name === "style") return [toFlag(tag.offset, describeTag(tag), "A <style> element has no effect in a POS extension. POS takes no CSS.")];
  const elementFlags = isHtmlElement(tag) ? [toFlag(tag.offset, describeTag(tag), `${describeTag(tag)} is an HTML element. A POS extension renders s-* components only.`)] : [];
  const attributeFlags = tag.attributes
    .filter((attribute) => STYLE_ATTRIBUTES.includes(attribute.name))
    .map((attribute) => toFlag(attribute.offset, attribute.name, `The ${attribute.name} attribute has no effect on an s-* component. POS takes no CSS.`));
  return [...elementFlags, ...attributeFlags];
}

/**
 * A hex code that is only digits, such as the order name "#1001", counts as a colour only when
 * the key before it says colour. Other hex codes and colour functions count anywhere in a string.
 */
export const checkNoCss: PosCheck = {
  ruleId: RULE_ID,
  needsTarget: false,
  run: ({ source, script, tags }): PosRawFlag[] => {
    const colourFlags = script.literals.flatMap((literal) => {
      const key = readKeyBefore(source, script.code, script.literals, literal);
      const isColourKey = key !== null && COLOUR_KEY.test(key.name);
      return findRawColours(literal.text, isColourKey)
        .filter((match) => isColourKey || !NUMBERS_ONLY_HEX.test(match.text))
        .map((match) => toFlag(literal.start + match.index, match.text, COLOUR_MESSAGE));
    });
    return [...tags.flatMap(findStyleFlags), ...colourFlags];
  },
};

/** The one flag for a file passed with `language: "css"`. POS extensions take no CSS at all. */
export function createCssFileFlag(): DesignFlag {
  return { ruleId: RULE_ID, line: 1, column: 1, found: "A CSS file", message: "POS extensions take no CSS. Nothing in this file has an effect.", fixHint: FIX_HINT };
}
