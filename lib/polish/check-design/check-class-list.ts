import { checkDeclaration } from "./check-declaration";
import { checkTailwindClass, isTriggerVariant, parseTailwindClass, readArbitraryProperty } from "./check-tailwind-class";
import { type RawFlag } from "./design-flag";

const CLASS_TOKEN = /\S+/g;

function checkArbitraryProperty(token: string, offset: number): RawFlag[] {
  const parsed = parseTailwindClass(token);
  const arbitrary = readArbitraryProperty(parsed);
  if (!arbitrary) return [];
  const isReducedMotion = parsed.variants.includes("motion-reduce");
  const hasTrigger = parsed.variants.some(isTriggerVariant);
  return checkDeclaration(
    {
      property: arbitrary.property,
      value: arbitrary.value,
      propertyOffset: offset + parsed.utilityOffset + 1,
      valueOffset: offset + arbitrary.valueOffset,
    },
    { isReducedMotion, hasTrigger, isInsideKeyframes: false, isStartFrame: false, isExitState: false, siblings: [] },
  );
}

/** Checks a whitespace-separated list of Tailwind classes. `baseOffset` is where the list starts in the source. */
export function checkClassList(classList: string, baseOffset: number): RawFlag[] {
  return [...classList.matchAll(CLASS_TOKEN)].flatMap((match) => {
    const offset = baseOffset + (match.index ?? 0);
    return [...checkTailwindClass(match[0], offset), ...checkArbitraryProperty(match[0], offset)];
  });
}
