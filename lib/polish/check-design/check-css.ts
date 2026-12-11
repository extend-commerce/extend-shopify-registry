import { checkDeclaration, type DeclarationContext } from "./check-declaration";
import { checkClassList } from "./check-class-list";
import { type RawFlag } from "./design-flag";
import { EXIT_STATE_PATTERN } from "./exit-state";
import { maskCss, parseCss, type CssBlock } from "./parse-css";

type BlockContext = {
  isReducedMotion: boolean;
  isHoverGated: boolean;
  hasTrigger: boolean;
  isInsideKeyframes: boolean;
  isStartFrame: boolean;
  selectorText: string;
};

const HOVER_GATE = /(?:^|[^\w-])hover\s*:\s*hover/i;
const REDUCED_MOTION = /prefers-reduced-motion\s*:\s*reduce/i;
const HOVER_PSEUDO_CLASS = /:hover(?![\w-])/g;
const NEGATED_HOVER = /:not\(\s*:hover\s*\)/g;
const TRIGGER_PSEUDO_CLASS =
  /:(?:hover|focus|focus-visible|focus-within|active|checked|target|popover-open|open|modal|disabled|invalid|valid|indeterminate|has|state)(?![\w-])/;
const TRIGGER_ATTRIBUTE = /\[\s*(?:data-|aria-|open|hidden|popover|disabled)/;
const TRIGGER_CLASS_WORDS = new Set([
  "open", "opened", "active", "show", "shown", "visible", "expanded", "enter", "entering", "entered", "loading",
  "selected", "checked", "hidden", "collapsed", "closing", "closed", "is", "has",
]);
const START_FRAME = /^(?:from|0(?:\.0+)?%)$/i;

// A selector is a trigger when something the merchant did can switch it on.
function isTriggerSelector(rawSelector: string): boolean {
  if (TRIGGER_PSEUDO_CLASS.test(rawSelector) || TRIGGER_ATTRIBUTE.test(rawSelector)) return true;
  const classNames = [...rawSelector.matchAll(/\.([\w-]+)/g)].map((match) => match[1]);
  return classNames.some((className) => className.split(/[-_]/).some((word) => TRIGGER_CLASS_WORDS.has(word.toLowerCase())));
}

function isStartFrameSelector(rawSelector: string): boolean {
  return rawSelector.split(",").some((frame) => START_FRAME.test(frame.trim()));
}

function describeAtRuleParams(block: CssBlock): string {
  return block.prelude.replace(/^@[\w-]+/, "");
}

function deriveContext(block: CssBlock, parent: BlockContext): BlockContext {
  if (block.atName === "keyframes" || block.atName === "-webkit-keyframes") {
    return { ...parent, isInsideKeyframes: true };
  }
  if (block.atName !== null) {
    const params = describeAtRuleParams(block);
    return {
      ...parent,
      isReducedMotion: parent.isReducedMotion || (block.atName === "media" && REDUCED_MOTION.test(params)),
      isHoverGated: parent.isHoverGated || (block.atName === "media" && HOVER_GATE.test(params)),
    };
  }
  if (parent.isInsideKeyframes) return { ...parent, isStartFrame: isStartFrameSelector(block.rawPrelude) };
  return {
    ...parent,
    hasTrigger: parent.hasTrigger || isTriggerSelector(block.rawPrelude),
    selectorText: `${parent.selectorText} ${block.rawPrelude}`,
  };
}

function checkHover(block: CssBlock, context: BlockContext): RawFlag[] {
  if (block.atName !== null || context.isHoverGated || context.isInsideKeyframes) return [];
  const selector = block.prelude.replace(NEGATED_HOVER, (negated) => " ".repeat(negated.length));
  return [...selector.matchAll(HOVER_PSEUDO_CLASS)].map((match) => ({
    check: "ungatedHover",
    offset: block.preludeOffset + (match.index ?? 0),
    found: block.rawPrelude.trim(),
  }));
}

function checkStatements(block: CssBlock): RawFlag[] {
  return block.statements.flatMap((statement): RawFlag[] => {
    if (statement.name === "apply") return checkClassList(statement.params, statement.paramsOffset);
    const isUngatedHoverVariant =
      statement.name === "custom-variant" && /:hover(?![\w-])/.test(statement.params) && !HOVER_GATE.test(statement.params);
    return isUngatedHoverVariant
      ? [{ check: "ungatedHover", offset: statement.paramsOffset, found: `@custom-variant${statement.params}` }]
      : [];
  });
}

function checkBlock(block: CssBlock, parentContext: BlockContext, isRoot: boolean): RawFlag[] {
  const context = isRoot ? parentContext : deriveContext(block, parentContext);
  const declarationContext: DeclarationContext = {
    isReducedMotion: context.isReducedMotion,
    hasTrigger: context.hasTrigger,
    isInsideKeyframes: context.isInsideKeyframes,
    isStartFrame: context.isStartFrame,
    isExitState: EXIT_STATE_PATTERN.test(context.selectorText),
    siblings: block.declarations,
  };
  return [
    ...checkHover(block, context),
    ...checkStatements(block),
    ...block.declarations.flatMap((declaration) => checkDeclaration(declaration, declarationContext)),
    ...block.children.flatMap((child) => checkBlock(child, context, false)),
  ];
}

const ROOT_CONTEXT: BlockContext = {
  isReducedMotion: false,
  isHoverGated: false,
  hasTrigger: false,
  isInsideKeyframes: false,
  isStartFrame: false,
  selectorText: "",
};

/**
 * Checks CSS text. `baseOffset` is where the text starts in the file the caller was given,
 * so flags point at the real line when the CSS sits inside a template literal.
 */
export function checkCss(cssText: string, baseOffset: number): RawFlag[] {
  const root = parseCss(maskCss(cssText), cssText, baseOffset);
  return checkBlock(root, ROOT_CONTEXT, true);
}
