// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from "vitest";

import { readPosIcons, readPosTagShapes, readPosTags, readPosTargets } from "@/scripts/read-pos-types.mjs";

import { POS_ELEMENT_CLASSES } from "../elements/define-pos-elements";
import type { PropSpec } from "../elements/element-spec";
import { NOT_DRAWN } from "../elements/not-drawn";
import { PENDING_TAGS } from "../elements/pending-tags";
import { KNOWN_POS_ICONS, KNOWN_POS_TARGETS } from "../known-package-surface";

type TagShapes = ReturnType<typeof readPosTagShapes>;
type PackagePropShape = TagShapes[string]["props"][string];

interface PropContract {
  readonly kind: PropSpec["type"];
  readonly values: readonly string[];
  readonly modifiers: readonly string[];
  readonly maxParts: number;
  readonly allowsLength: boolean;
}

const DRIFT_TIMEOUT = 60_000;
const DRIFT_HELP = "Shopify's types changed. Read the changelog, update the element, then update the list.";

function difference(left: readonly string[], right: readonly string[]): string[] {
  return left.filter((name) => !right.includes(name));
}

function describeSpecProp(spec: PropSpec, notDrawn: readonly string[]): PropContract {
  if (spec.type !== "keyword") return { kind: spec.type, values: [], modifiers: [], maxParts: 1, allowsLength: false };
  return {
    kind: "keyword",
    values: [...spec.values, ...notDrawn].sort(),
    modifiers: [...(spec.modifiers ?? [])].sort(),
    maxParts: spec.maxParts ?? 1,
    allowsLength: spec.allowsLength ?? false,
  };
}

function describePackageProp(shape: PackagePropShape): PropContract {
  const base = { values: shape.keywords, modifiers: shape.modifiers, maxParts: shape.maxParts, allowsLength: shape.hasLength };
  if (shape.hasObject) return { ...base, kind: "object" };
  if (shape.hasBoolean) return { ...base, kind: "boolean" };
  if (shape.hasNumber) return { ...base, kind: "number" };
  if (shape.keywords.length > 0 || shape.hasLength) return { ...base, kind: "keyword" };
  return { ...base, kind: "string" };
}

function readNotDrawnValues(tag: string, prop: string): string[] {
  return NOT_DRAWN.filter((entry) => entry.tag === tag && entry.prop === prop).map((entry) => entry.value);
}

let packageShapes: TagShapes;

beforeAll(() => {
  packageShapes = readPosTagShapes();
}, DRIFT_TIMEOUT);

describe("the tag list", () => {
  const packageTags = readPosTags();
  const definedTags = POS_ELEMENT_CLASSES.map((elementClass) => elementClass.spec.tag);

  it("is the defined elements plus the pending ones, with nothing missing and nothing extra", () => {
    const known = [...definedTags, ...PENDING_TAGS];
    expect({ missing: difference(packageTags, known), extra: difference(known, packageTags) }).toEqual({ missing: [], extra: [] });
  });

  it("lists no tag twice and no tag as both defined and pending", () => {
    expect(difference(definedTags, PENDING_TAGS)).toEqual(definedTags);
    expect(new Set([...definedTags, ...PENDING_TAGS]).size).toBe(definedTags.length + PENDING_TAGS.length);
  });

  it("finds the tags in the package's type files", () => {
    expect(packageTags.length).toBeGreaterThan(0);
    expect(packageTags.every((tag) => /^s-[a-z-]+$/.test(tag))).toBe(true);
  });
});

describe("props, values, events and slots", () => {
  it.each(POS_ELEMENT_CLASSES.map((elementClass) => [elementClass.spec.tag, elementClass.spec] as const))("%s matches the package's types", (tag, spec) => {
    const shape = packageShapes[tag];
    if (!shape) throw new Error(`${tag} is not in the package. ${DRIFT_HELP}`);
    const packageProps = Object.keys(shape.props);
    const specProps = Object.keys(spec.props);
    expect({ missingProps: difference(packageProps, specProps), extraProps: difference(specProps, packageProps) }).toEqual({ missingProps: [], extraProps: [] });
    for (const name of packageProps) {
      expect(describeSpecProp(spec.props[name], readNotDrawnValues(tag, name)), `${tag} ${name}. ${DRIFT_HELP}`).toEqual(describePackageProp(shape.props[name]));
    }
    expect([...spec.events].sort(), `${tag} events`).toEqual(shape.events);
    expect([...spec.slots].sort(), `${tag} slots`).toEqual(shape.slots);
  });

  it("holds every NOT_DRAWN entry to a real value of a real prop, with a reason", () => {
    for (const entry of NOT_DRAWN) {
      expect(entry.reason.trim(), `${entry.tag} ${entry.prop} ${entry.value} needs a reason`).not.toBe("");
      expect(packageShapes[entry.tag]?.props[entry.prop]?.keywords, `${entry.tag} ${entry.prop} no longer allows ${entry.value}`).toContain(entry.value);
    }
  });
});

describe("the extension targets", () => {
  it("are the ones the previewer has been checked against", () => {
    const targets = readPosTargets();
    expect({ newInPackage: difference(targets, KNOWN_POS_TARGETS), goneFromPackage: difference(KNOWN_POS_TARGETS, targets) }).toEqual({
      newInPackage: [],
      goneFromPackage: [],
    });
  });
});

describe("the icons", () => {
  it("are the ones the previewer has been checked against", () => {
    const icons = readPosIcons();
    expect({ newInPackage: difference(icons, KNOWN_POS_ICONS), goneFromPackage: difference(KNOWN_POS_ICONS, icons) }).toEqual({
      newInPackage: [],
      goneFromPackage: [],
    });
  });
});
