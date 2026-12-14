import { CHECKOUT_ONLY, createFlag, escapeRegExp, type ExtensionCheck, type ExtensionCheckContext, type ExtensionRawFlag } from "./extension-check";

const BUYER_JOURNEY_PATH = String.raw`(?:[A-Za-z_$][\w$]*\s*\??\.\s*)*buyerJourney`;
const DIRECT_CALLS = [
  /\buseBuyerJourneyIntercept\b/g,
  /\bbuyerJourney\s*\??\.\s*intercept\b/g,
  new RegExp(String.raw`\{[^{}]*\bintercept\b[^{}]*\}\s*=\s*${BUYER_JOURNEY_PATH}\b`, "g"),
  /\bbuyerJourney\s*:\s*\{[^{}]*\bintercept\b[^{}]*\}/g,
];
const ALIAS_DECLARATION = new RegExp(String.raw`\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*${BUYER_JOURNEY_PATH}\s*(?:;|\n|$)`, "g");
const AFTER_QUOTED_JOURNEY = /^\s*\]\s*\??\.\s*intercept\b/;
const BEFORE_BRACKET_NAME = /\bbuyerJourney\s*\??\.?\s*\[\s*["'`]$/;

function flagIntercept(offset: number, found: string): ExtensionRawFlag {
  return createFlag("EXT-BLK-02", offset, found, "Do not call buyerJourney.intercept or useBuyerJourneyIntercept.", "Use a cart and checkout validation function.");
}

function findAliasCalls(code: string): ExtensionRawFlag[] {
  const aliases = [...code.matchAll(ALIAS_DECLARATION)].map((match) => match[1]);
  return aliases.flatMap((alias) =>
    [...code.matchAll(new RegExp(String.raw`(?<![\w$.])${escapeRegExp(alias)}\s*\??\.\s*intercept\b`, "g"))].map((match) => flagIntercept(match.index, match[0])),
  );
}

function findBracketCalls({ script }: ExtensionCheckContext): ExtensionRawFlag[] {
  const interceptNames = script.literals
    .filter((literal) => literal.text === "intercept" && BEFORE_BRACKET_NAME.test(script.code.slice(0, literal.start)))
    .map((literal) => flagIntercept(literal.start, 'buyerJourney["intercept"]'));
  const quotedJourneys = script.literals
    .filter((literal) => literal.text === "buyerJourney" && AFTER_QUOTED_JOURNEY.test(script.code.slice(literal.end + 1)))
    .map((literal) => flagIntercept(literal.start, '["buyerJourney"].intercept'));
  return [...interceptNames, ...quotedJourneys];
}

/**
 * Sure cases only: the call, the optional call, a destructured name, an alias of buyerJourney and the bracket form.
 * Strings and comments are blanked first, so a mention in a comment passes.
 */
export const checkIntercept: ExtensionCheck = {
  ruleId: "EXT-BLK-02",
  surfaces: CHECKOUT_ONLY,
  needsTarget: false,
  run: (context) => {
    const { code } = context.script;
    const directFlags = DIRECT_CALLS.flatMap((pattern) => [...code.matchAll(pattern)].map((match) => flagIntercept(match.index, match[0])));
    return [...directFlags, ...findAliasCalls(code), ...findBracketCalls(context)];
  },
};
