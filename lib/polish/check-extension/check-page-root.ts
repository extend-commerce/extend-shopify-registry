import { type JsxTag } from "../check-jsx/scan-jsx-tags";
import { isReturnedByDeclaration } from "./find-own-return";
import { createFlag, CUSTOMER_ACCOUNT_ONLY, type ExtensionCheck, type ExtensionCheckContext, type ExtensionRawFlag } from "./extension-check";

const DECLARATION = /^(?:export\s+(?:default\s+)?)?(?:async\s+)?(?:function\b\s*\*?\s*([A-Za-z_$][\w$]*)?|(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=)|^export\s+default\b/gm;
const BEFORE_RENDER_ARGUMENT = /\brender\s*\(\s*$/;

type Declaration = { name: string | undefined; start: number; end: number; isDefaultExport: boolean };

function findDeclarations(code: string): Declaration[] {
  const matches = [...code.matchAll(DECLARATION)];
  return matches.map((match, position) => ({
    name: match[1] ?? match[2],
    start: match.index,
    end: matches[position + 1]?.index ?? code.length,
    isDefaultExport: /^export\s+default\b/.test(match[0]),
  }));
}

function isRootTag(tag: JsxTag): boolean {
  return tag.parent === null && !tag.isInExpression;
}

function isNotPage(tag: JsxTag): boolean {
  if (tag.name.startsWith("s-")) return tag.name !== "s-page";
  if (tag.name !== "") return false;
  const elements = tag.children.filter((child) => !child.isInExpression);
  return !tag.hasExpressionChild && elements.length > 0 && elements.every((child) => child.name.startsWith("s-") && child.name !== "s-page");
}

/**
 * The roots the file itself shows as the rendered root: the first argument of `render(`, and what the component
 * named there, or the default export, returns. A root that only an imported file can see is not one of them.
 */
function findRenderedRoots(context: ExtensionCheckContext): JsxTag[] {
  const { code } = context.script;
  const roots = context.tags.filter(isRootTag);
  const isRenderArgument = (tag: JsxTag) => BEFORE_RENDER_ARGUMENT.test(code.slice(0, tag.offset));
  const renderedNames = new Set(roots.filter(isRenderArgument).map((tag) => tag.name));
  const renderedDeclarations = findDeclarations(code).filter((declaration) => declaration.isDefaultExport || (declaration.name !== undefined && renderedNames.has(declaration.name)));
  const isReturnedByRenderedComponent = (tag: JsxTag) =>
    renderedDeclarations.some((declaration) => tag.offset > declaration.start && tag.offset < declaration.end && isReturnedByDeclaration(code, declaration.start, tag.offset));
  return roots.filter((tag) => isRenderArgument(tag) || isReturnedByRenderedComponent(tag));
}

export const checkPageRoot: ExtensionCheck = {
  ruleId: "CAC-PAG-01",
  surfaces: CUSTOMER_ACCOUNT_ONLY,
  needsTarget: true,
  run: (context, target): ExtensionRawFlag[] => {
    if (target.kind !== "full-page") return [];
    return findRenderedRoots(context)
      .filter(isNotPage)
      .map((tag) =>
        createFlag("CAC-PAG-01", tag.offset, `<${tag.name || "fragment"}>`, "The root of a full-page target is s-page.", "Wrap the page in s-page."),
      );
  },
};
