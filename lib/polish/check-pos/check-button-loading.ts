import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";
import { findAttribute, type JsxTag } from "./scan-jsx-tags";

const ASYNC_FUNCTION_DECLARATION = /\basync\s+function\s*\*?\s*([A-Za-z_$][\w$]*)/g;
const ASYNC_VARIABLE = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:useCallback\s*\(\s*)?async\b/g;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const FUNCTION_START = /^(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>|^function\b/;

function escapeForRegExp(text: string): string {
  return text.replace(/[$()*+.?[\\\]^{|}]/g, "\\$&");
}

function readAsyncNames(code: string): string[] {
  return [...code.matchAll(ASYNC_FUNCTION_DECLARATION), ...code.matchAll(ASYNC_VARIABLE)].map((match) => match[1]);
}

// The code between the braces of `onClick={...}`. null when the value is a string or missing.
function readHandlerCode(button: JsxTag): string | null {
  const valueText = findAttribute(button, "onClick")?.valueText;
  if (valueText === undefined || valueText === null || !valueText.startsWith("{")) return null;
  return valueText.slice(1, -1).trim();
}

function callsAny(code: string, names: string[]): boolean {
  return names.some((name) => new RegExp(`\\b${escapeForRegExp(name)}\\s*\\(`).test(code));
}

function isAsyncHandler(handlerCode: string, asyncNames: string[]): boolean {
  if (/^async\b/.test(handlerCode)) return true;
  if (IDENTIFIER.test(handlerCode)) return asyncNames.includes(handlerCode);
  return FUNCTION_START.test(handlerCode) && callsAny(handlerCode, asyncNames);
}

/**
 * Reads an `onClick` that is an inline async function, the name of a function declared async in
 * the same file, or an inline function that calls one. It does not follow imports or props.
 */
export const checkButtonLoading: PosCheck = {
  ruleId: "POS-ACT-04",
  needsTarget: false,
  run: ({ script, tags }): PosRawFlag[] => {
    const asyncNames = readAsyncNames(script.code);
    return tags
      .filter((tag) => tag.name === "s-button" && !tag.hasSpread && findAttribute(tag, "loading") === undefined)
      .filter((tag) => {
        const handlerCode = readHandlerCode(tag);
        return handlerCode !== null && isAsyncHandler(handlerCode, asyncNames);
      })
      .map((tag) => ({
        ruleId: "POS-ACT-04",
        offset: tag.offset,
        found: describeTag(tag),
        message: "This s-button runs async work on click and has no loading attribute, so a second tap can start the work again.",
        fixHint: "Keep a state that is true while the work runs and set loading={isSaving} on the button.",
      }));
  },
};
