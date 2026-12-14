// A parameter list longer than this is not read, so a function with one is not seen as a function body.
const LOOK_BACK_LIMIT = 2000;
const CONTROL_KEYWORDS = new Set(["if", "for", "while", "switch", "catch", "with"]);
const TYPED_RETURN_END = /\)(\s*:\s*[^(){};=]+)$/;
const ARROW_BEFORE_VALUE = /=>[\s(]*$/;
const RETURN_BEFORE_VALUE = /\breturn[\s(]*$/;

function findOpeningParenthesis(code: string, closeIndex: number): number {
  let depth = 0;
  for (let index = closeIndex; index >= 0; index--) {
    if (code[index] === ")") depth++;
    if (code[index] === "(") depth--;
    if (depth === 0) return index;
  }
  return -1;
}

/** True when the `{` at the index opens the body of a function: after `=>`, or after the parameters. */
function isFunctionBody(code: string, braceIndex: number): boolean {
  const before = code.slice(Math.max(0, braceIndex - LOOK_BACK_LIMIT), braceIndex).trimEnd();
  if (before.endsWith("=>")) return true;
  const typedReturn = TYPED_RETURN_END.exec(before);
  const closeIndex = before.endsWith(")") ? before.length - 1 : typedReturn?.index;
  if (closeIndex === undefined) return false;
  const openIndex = findOpeningParenthesis(before, closeIndex);
  if (openIndex < 0) return false;
  const keyword = /([A-Za-z_$][\w$]*)\s*$/.exec(before.slice(0, openIndex))?.[1];
  return keyword === undefined || !CONTROL_KEYWORDS.has(keyword);
}

function countOpenFunctionBodies(code: string, from: number, to: number): number {
  const stack: boolean[] = [];
  for (let index = from; index < to; index++) {
    if (code[index] === "{") stack.push(isFunctionBody(code, index));
    if (code[index] === "}") stack.pop();
  }
  return stack.filter(Boolean).length;
}

/**
 * True when the value that starts at the offset is returned by the function a declaration starts, and not by a
 * function nested in it: `return <x />` in its own body, or an arrow with no braces. A `.map` callback is nested.
 * `code` has comments and string bodies blanked.
 */
export function isReturnedByDeclaration(code: string, declarationStart: number, valueOffset: number): boolean {
  const before = code.slice(0, valueOffset);
  const openBodies = countOpenFunctionBodies(code, declarationStart, valueOffset);
  if (ARROW_BEFORE_VALUE.test(before)) return openBodies === 0;
  if (RETURN_BEFORE_VALUE.test(before)) return openBodies === 1;
  return false;
}
