import { type PosCheck, type PosRawFlag } from "./pos-check";

const TARGET_ONLY_API = /\bshopify\s*\??\.\s*(navigation|scanner)\b|\{[^{}]*\b(navigation|scanner)\b[^{}]*\}\s*=\s*shopify\b/g;
// The Navigation API is also a global, as Shopify's docs and templates write it: navigation.navigate("screen").
const NAVIGATION_MEMBER = String.raw`(navigation)\s*\??\.\s*(?:navigate|back|currentEntry|addEventListener|removeEventListener)\b`;
const WINDOW_NAVIGATION = new RegExp(String.raw`(?<![\w$.])(?:window|globalThis|self)\s*\??\.\s*${NAVIGATION_MEMBER}`, "g");
const BARE_NAVIGATION = new RegExp(String.raw`(?<![\w$.])${NAVIGATION_MEMBER}`, "g");
// A declaration, an import, a parameter or a destructured value may give the file its own `navigation`. A bare use is
// then not surely the global, and a wrong flag would send an agent to change valid code, so the check leaves it alone.
const MAYBE_OWN_NAVIGATION = /\b(?:const|let|var|function|import|as)\s+navigation\b|(?<![\w$.])navigation\s*\??\s*[,)}\]:=]/;

function findTargetOnlyUses(code: string): RegExpExecArray[] {
  const bareUses = MAYBE_OWN_NAVIGATION.test(code) ? [] : code.matchAll(BARE_NAVIGATION);
  return [...code.matchAll(TARGET_ONLY_API), ...code.matchAll(WINDOW_NAVIGATION), ...bareUses];
}

export const checkTargetOnlyApis: PosCheck = {
  ruleId: "POS-TGT-08",
  needsTarget: true,
  run: ({ script }, target): PosRawFlag[] => {
    if (target.kind === "modal") return [];
    return findTargetOnlyUses(script.code).map((match) => {
      const apiName = match[1] ?? match[2];
      return {
        ruleId: "POS-TGT-08",
        offset: match.index,
        found: match[0].trim(),
        message: `The ${apiName} API works only on modal action targets. ${target.name} is not one.`,
        fixHint: `Move the work that needs ${apiName} into the modal target, and open it from here with shopify.action.presentModal().`,
      };
    });
  },
};
