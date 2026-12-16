import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";
import { readAttributeString, type JsxTag } from "./scan-jsx-tags";

const SIZE_ATTRIBUTES = [
  "blockSize",
  "maxBlockSize",
  "maxInlineSize",
  "minBlockSize",
  "minInlineSize",
  "inlineSize",
  "block-size",
  "max-block-size",
  "max-inline-size",
  "min-block-size",
  "min-inline-size",
  "inline-size",
];
const SCROLL_CONTAINER = "s-scroll-box";
const PERCENTAGE = /\d\s*%/;

function findPercentageSize(stack: JsxTag): string | null {
  for (const name of SIZE_ATTRIBUTES) {
    const value = readAttributeString(stack, name);
    if (value !== null && PERCENTAGE.test(value)) return `${name}="${value}"`;
  }
  return null;
}

function hasScrollContainerAncestor(tag: JsxTag): boolean {
  for (let ancestor = tag.parent; ancestor !== null; ancestor = ancestor.parent) {
    if (ancestor.name === SCROLL_CONTAINER) return true;
  }
  return false;
}

/** Reads plain string sizes only. A size kept in a variable, or written as a template literal with `${...}`, is not followed. */
export const checkStackPercentageSize: PosCheck = {
  ruleId: "POS-TCH-07",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => tag.name === "s-stack" && hasScrollContainerAncestor(tag))
      .flatMap((stack) => {
        const size = findPercentageSize(stack);
        if (size === null) return [];
        return [
          {
            ruleId: "POS-TCH-07",
            offset: stack.offset,
            found: `${describeTag(stack)} ${size}`,
            message: `This s-stack has a percentage size inside an ${SCROLL_CONTAINER}. On a phone it does not behave as expected there.`,
            fixHint: "Size the stack in pixels, or leave it to fit its content. Use padding and gap for the space.",
          },
        ];
      }),
};
