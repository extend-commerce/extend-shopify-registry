import { type RawFlag } from "./design-flag";
import { EXIT_STATE_PATTERN } from "./exit-state";
import { findRawColours } from "./colours";
import { isEaseInCurve, parseCubicBezier } from "./easing";
import { isDurationOutsideRange, parseTimeToMilliseconds, splitTopLevel } from "./motion-values";

export type ParsedClass = { variants: string[]; utility: string; utilityOffset: number };

// Tailwind v4 wraps hover: in @media (hover: hover), so the plain variant is safe.
// These variants only change when a utility applies, not what triggers it.
const NON_TRIGGER_VARIANTS = new Set([
  "sm", "md", "lg", "xl", "2xl", "dark", "light", "motion-safe", "motion-reduce", "print", "rtl", "ltr",
  "portrait", "landscape", "first", "last", "odd", "even", "only", "first-of-type", "last-of-type",
  "contrast-more", "contrast-less", "forced-colors", "starting",
]);
const NON_TRIGGER_VARIANT_PATTERN = /^(?:min|max|supports|@)/;
const BUILT_IN_NON_ENTRANCE_ANIMATIONS = new Set(["none", "out", "spin", "ping", "pulse", "bounce"]);
const BACKDROP_UTILITY = /^backdrop-(?:blur|brightness|contrast|grayscale|hue-rotate|invert|opacity|saturate|sepia|filter)(?:$|-)/;
const COLOUR_PREFIXES =
  "bg|text|border(?:-[xytrblse])?|ring|ring-offset|outline|fill|stroke|from|via|to|shadow|inset-shadow|inset-ring|drop-shadow|divide|accent|caret|decoration|placeholder|stop";
const PALETTE_COLOUR = new RegExp(
  `^(?:${COLOUR_PREFIXES})-(?:(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)|black|white)(?:/[\\w.%\\[\\]-]+)?$`,
);
const ARBITRARY_COLOUR = new RegExp(`^(?:${COLOUR_PREFIXES})-\\[(.+)\\]$`);
const ARBITRARY_PROPERTY = /^\[([a-z-]+):(.+)\]$/i;

export function parseTailwindClass(token: string): ParsedClass {
  const variants: string[] = [];
  let depth = 0;
  let current = "";
  for (const character of token) {
    if (character === "[" || character === "(") depth++;
    else if (character === "]" || character === ")") depth = Math.max(0, depth - 1);
    if (character === ":" && depth === 0) {
      variants.push(current);
      current = "";
    } else {
      current += character;
    }
  }
  const utility = current.replace(/^!?-?/, "").replace(/!$/, "");
  return { variants, utility, utilityOffset: token.length - current.length + (current.length - current.replace(/^!?-?/, "").length) };
}

function readArbitraryValue(utility: string): string | null {
  const match = /^[\w-]+-\[(.+)\]$/.exec(utility);
  return match ? match[1].replace(/_/g, " ") : null;
}

export function isTriggerVariant(variant: string): boolean {
  return !NON_TRIGGER_VARIANTS.has(variant) && !NON_TRIGGER_VARIANT_PATTERN.test(variant);
}

function checkTransitionAll(utility: string, offset: number): RawFlag[] {
  const arbitrary = utility.startsWith("transition-") ? readArbitraryValue(utility) : null;
  const isAll = utility === "transition-all" || (arbitrary !== null && /(^|[\s,])all([\s,]|$)/.test(arbitrary));
  return isAll ? [{ check: "transitionAll", offset, found: utility }] : [];
}

function checkEasing(utility: string, offset: number): RawFlag[] {
  if (utility === "ease-in") return [{ check: "easeIn", offset, found: utility }];
  const arbitrary = utility.startsWith("ease-") ? readArbitraryValue(utility) : null;
  const curve = arbitrary ? parseCubicBezier(arbitrary.replace(/\s/g, "")) : null;
  return curve && isEaseInCurve(curve) ? [{ check: "easeIn", offset, found: utility }] : [];
}

function checkScaleZero(utility: string, variants: string[], offset: number): RawFlag[] {
  const isScaleZero = /^scale-(?:0|\[0(?:\.0+)?%?\])$/.test(utility);
  const isExit = variants.some((variant) => EXIT_STATE_PATTERN.test(variant));
  return isScaleZero && !isExit ? [{ check: "scaleZero", offset, found: utility }] : [];
}

function checkBackdrop(utility: string, offset: number): RawFlag[] {
  const isBackdrop = BACKDROP_UTILITY.test(utility) && !utility.endsWith("-none");
  return isBackdrop ? [{ check: "backdropFilter", offset, found: utility }] : [];
}

function checkColour(utility: string, offset: number): RawFlag[] {
  if (PALETTE_COLOUR.test(utility)) return [{ check: "rawColour", offset, found: utility }];
  const arbitrary = ARBITRARY_COLOUR.exec(utility);
  if (!arbitrary) return [];
  const value = arbitrary[1].replace(/_/g, " ");
  const isRaw = findRawColours(value, false).length > 0;
  return isRaw ? [{ check: "rawColour", offset, found: utility }] : [];
}

function checkArbitraryHover(variants: string[], utility: string, offset: number): RawFlag[] {
  const ungated = variants.find((variant) => variant.startsWith("[") && /:hover(?![\w-])/.test(variant) && !variant.includes("@media"));
  return ungated ? [{ check: "ungatedHover", offset, found: `${ungated}:${utility}` }] : [];
}

function checkDuration(utility: string, variants: string[], offset: number): RawFlag[] {
  if (variants.includes("motion-reduce")) return [];
  const match = /^duration-(?:(\d+)|\[(.+)\])$/.exec(utility);
  if (!match) return [];
  const milliseconds = match[1] !== undefined ? Number(match[1]) : parseTimeToMilliseconds(match[2]);
  const isOutside = milliseconds !== null && isDurationOutsideRange(milliseconds);
  return isOutside ? [{ check: "motionDuration", offset, found: utility }] : [];
}

function readAnimationDurations(arbitrary: string): number[] {
  const durations: number[] = [];
  for (const item of splitTopLevel(arbitrary, ",")) {
    for (const token of splitTopLevel(item.text, " ")) {
      const milliseconds = parseTimeToMilliseconds(token.text);
      if (milliseconds === null) continue;
      durations.push(milliseconds);
      break;
    }
  }
  return durations;
}

function checkAnimation(utility: string, variants: string[], offset: number): RawFlag[] {
  if (!utility.startsWith("animate-")) return [];
  const name = utility.slice("animate-".length);
  const arbitrary = readArbitraryValue(utility);
  const flags: RawFlag[] = [];

  const isInfinite = arbitrary !== null && /\binfinite\b/i.test(arbitrary);
  const isStaticLoop = BUILT_IN_NON_ENTRANCE_ANIMATIONS.has(name) || isInfinite || name.startsWith("(");
  const isTriggered = variants.some(isTriggerVariant);
  if (!isStaticLoop && !isTriggered) flags.push({ check: "pageLoadAnimation", offset, found: utility });

  const isOutsideRange = arbitrary !== null && !isInfinite && !variants.includes("motion-reduce") &&
    readAnimationDurations(arbitrary).some(isDurationOutsideRange);
  if (isOutsideRange) flags.push({ check: "motionDuration", offset, found: utility });
  return flags;
}

/** Checks one Tailwind class, for example `data-[state=open]:duration-300`, at `offset` in the source. */
export function checkTailwindClass(token: string, offset: number): RawFlag[] {
  const { variants, utility } = parseTailwindClass(token);
  return [
    ...checkTransitionAll(utility, offset),
    ...checkEasing(utility, offset),
    ...checkScaleZero(utility, variants, offset),
    ...checkBackdrop(utility, offset),
    ...checkColour(utility, offset),
    ...checkArbitraryHover(variants, utility, offset),
    ...checkDuration(utility, variants, offset),
    ...checkAnimation(utility, variants, offset),
  ];
}

/** Reads a `[property:value]` class, so the caller can check it like a CSS declaration. */
export function readArbitraryProperty(parsed: ParsedClass): { property: string; value: string; valueOffset: number } | null {
  const match = ARBITRARY_PROPERTY.exec(parsed.utility);
  if (!match) return null;
  return {
    property: match[1].toLowerCase(),
    value: match[2].replace(/_/g, " "),
    valueOffset: parsed.utilityOffset + 1 + match[1].length + 1,
  };
}
