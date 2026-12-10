import { findRawColours } from "./colours";
import { type RawFlag } from "./design-flag";
import { isEaseInCurve, parseCubicBezier } from "./easing";
import { isDurationOutsideRange, parseTimeToMilliseconds, splitTopLevel } from "./motion-values";
import { type CssDeclaration } from "./parse-css";

export type DeclarationContext = {
  isReducedMotion: boolean;
  hasTrigger: boolean;
  isInsideKeyframes: boolean;
  isStartFrame: boolean;
  isExitState: boolean;
  siblings: CssDeclaration[];
};

const TRANSITION_PROPERTIES = new Set(["transition", "transition-property"]);
const TIMING_PROPERTIES = new Set(["transition", "transition-timing-function", "animation", "animation-timing-function"]);
const DURATION_PROPERTIES = new Set(["transition", "transition-duration", "animation", "animation-duration"]);
const ANIMATION_PROPERTIES = new Set(["animation", "animation-name"]);
const COLOUR_PROPERTIES = new Set([
  "background", "border", "border-top", "border-right", "border-bottom", "border-left", "outline", "box-shadow",
  "text-shadow", "fill", "stroke", "filter", "text-decoration", "column-rule", "mask", "-webkit-mask",
]);
const RESET_VALUES = new Set(["none", "initial", "inherit", "unset", "revert", "revert-layer"]);
const ZERO_NUMBER = /^[+-]?(?:0+\.?0*|\.0+)%?$/;
const SCALE_FUNCTION = /(^|[^\w-])(scale3d|scale)\(([^)]*)\)/gi;

function unprefix(property: string): string {
  return property.replace(/^-(?:webkit|moz|ms|o)-/, "");
}

export function isCheckedProperty(property: string): boolean {
  const unprefixed = unprefix(property);
  const isMotion =
    TIMING_PROPERTIES.has(unprefixed) ||
    TRANSITION_PROPERTIES.has(unprefixed) ||
    DURATION_PROPERTIES.has(unprefixed) ||
    ANIMATION_PROPERTIES.has(unprefixed);
  return isMotion || ["transform", "scale", "backdrop-filter"].includes(unprefixed) || isColourProperty(unprefixed);
}

function isColourProperty(property: string): boolean {
  return property.startsWith("--") || property.includes("color") || COLOUR_PROPERTIES.has(property);
}

function readAllTokens(value: string): { text: string; offset: number }[] {
  return splitTopLevel(value, ",").flatMap((item) =>
    splitTopLevel(item.text, " ").map((token) => ({ text: token.text, offset: item.offset + token.offset })),
  );
}

function checkTransitionAll(declaration: CssDeclaration, property: string): RawFlag[] {
  if (!TRANSITION_PROPERTIES.has(property)) return [];
  return readAllTokens(declaration.value)
    .filter((token) => token.text.toLowerCase() === "all")
    .map((token) => ({ check: "transitionAll", offset: declaration.valueOffset + token.offset, found: `${declaration.property}: ${declaration.value.trim()}` }));
}

function checkEasing(declaration: CssDeclaration, property: string): RawFlag[] {
  const isCustom = property.startsWith("--");
  if (!isCustom && !TIMING_PROPERTIES.has(property)) return [];
  return readAllTokens(declaration.value).flatMap((token): RawFlag[] => {
    const lowered = token.text.toLowerCase();
    const curve = parseCubicBezier(lowered);
    const isEaseIn = lowered === "ease-in" || (curve !== null && isEaseInCurve(curve));
    return isEaseIn ? [{ check: "easeIn", offset: declaration.valueOffset + token.offset, found: token.text }] : [];
  });
}

function isZeroScale(argumentsText: string, functionName: string): boolean {
  const scaleArguments = argumentsText.split(/[\s,]+/).filter(Boolean);
  const checked = functionName.toLowerCase() === "scale3d" ? scaleArguments.slice(0, 2) : scaleArguments;
  return checked.length > 0 && checked.every((argument) => ZERO_NUMBER.test(argument));
}

function checkScaleZero(declaration: CssDeclaration, property: string, context: DeclarationContext): RawFlag[] {
  const isEntering = !context.isExitState && (!context.isInsideKeyframes || context.isStartFrame);
  if (!isEntering) return [];
  if (property === "scale") {
    const scaleTokens = declaration.value.trim().split(/\s+/).slice(0, 2);
    const isZero = scaleTokens.every((token) => ZERO_NUMBER.test(token));
    return isZero ? [{ check: "scaleZero", offset: declaration.valueOffset, found: `scale: ${declaration.value.trim()}` }] : [];
  }
  if (property !== "transform") return [];
  return [...declaration.value.matchAll(SCALE_FUNCTION)]
    .filter((call) => isZeroScale(call[3], call[2]))
    .map((call) => ({
      check: "scaleZero",
      offset: declaration.valueOffset + (call.index ?? 0) + call[1].length,
      found: call[0].slice(call[1].length),
    }));
}

function checkBackdropFilter(declaration: CssDeclaration, property: string): RawFlag[] {
  if (property !== "backdrop-filter") return [];
  const isReset = RESET_VALUES.has(declaration.value.trim().toLowerCase());
  const found = `${declaration.property}: ${declaration.value.trim()}`;
  return isReset ? [] : [{ check: "backdropFilter", offset: declaration.propertyOffset, found }];
}

function checkColours(declaration: CssDeclaration): RawFlag[] {
  if (declaration.property.startsWith("--es-")) return [];
  const shouldIncludeNamed = isColourProperty(declaration.property);
  return findRawColours(declaration.value, shouldIncludeNamed).map((match) => ({
    check: "rawColour",
    offset: declaration.valueOffset + match.index,
    found: match.text,
  }));
}

function isInfiniteLoop(declaration: CssDeclaration, siblings: CssDeclaration[]): boolean {
  const hasInfiniteSibling = siblings.some(
    (sibling) => sibling.property === "animation-iteration-count" && /\binfinite\b/i.test(sibling.value),
  );
  return hasInfiniteSibling || /\binfinite\b/i.test(declaration.value);
}

function checkDuration(declaration: CssDeclaration, property: string, context: DeclarationContext): RawFlag[] {
  if (!DURATION_PROPERTIES.has(property) || context.isReducedMotion) return [];
  if (property.startsWith("animation") && isInfiniteLoop(declaration, context.siblings)) return [];
  return splitTopLevel(declaration.value, ",").flatMap((item): RawFlag[] => {
    const duration = splitTopLevel(item.text, " ")
      .map((token) => ({ token, milliseconds: parseTimeToMilliseconds(token.text) }))
      .find((candidate) => candidate.milliseconds !== null);
    if (!duration || duration.milliseconds === null || !isDurationOutsideRange(duration.milliseconds)) return [];
    return [{ check: "motionDuration", offset: declaration.valueOffset + item.offset + duration.token.offset, found: duration.token.text }];
  });
}

function checkPageLoadAnimation(declaration: CssDeclaration, property: string, context: DeclarationContext): RawFlag[] {
  if (!ANIMATION_PROPERTIES.has(property)) return [];
  if (context.isInsideKeyframes || context.isReducedMotion || context.hasTrigger) return [];
  const value = declaration.value.trim().toLowerCase();
  if (RESET_VALUES.has(value) || value.includes("var(")) return [];
  if (isInfiniteLoop(declaration, context.siblings)) return [];
  return [{ check: "pageLoadAnimation", offset: declaration.propertyOffset, found: `${declaration.property}: ${declaration.value.trim()}` }];
}

/** Runs every declaration-level check on one CSS declaration. Offsets are absolute in the source. */
export function checkDeclaration(declaration: CssDeclaration, context: DeclarationContext): RawFlag[] {
  const property = unprefix(declaration.property);
  return [
    ...checkTransitionAll(declaration, property),
    ...checkEasing(declaration, property),
    ...checkScaleZero(declaration, property, context),
    ...checkBackdropFilter(declaration, property),
    ...checkColours(declaration),
    ...checkDuration(declaration, property, context),
    ...checkPageLoadAnimation(declaration, property, context),
  ];
}
