// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from "vitest";

import { readExtensionTagShapes, readExtensionTags } from "@/scripts/read-extension-types.mjs";

import { EXTENSION_ELEMENT_CLASSES } from "../elements/define-extension-elements";
import type { PropSpec } from "../../_pos/elements/element-spec";
import { NOT_DRAWN_YET } from "../elements/not-drawn-yet";

type TagShapes = ReturnType<typeof readExtensionTagShapes>;

interface PropContract {
  readonly kind: PropSpec["type"];
  readonly values: readonly string[];
  readonly modifiers: readonly string[];
  readonly maxParts: number;
  readonly allowsLength: boolean;
  readonly forms: readonly string[];
}

const DRIFT_TIMEOUT = 60_000;

function difference(left: readonly string[], right: readonly string[]): string[] {
  return left.filter((name) => !right.includes(name));
}

function describeSpecProp(spec: PropSpec): PropContract {
  if (spec.type !== "keyword") return { kind: spec.type, values: [], modifiers: [], maxParts: 1, allowsLength: false, forms: [] };
  return {
    kind: "keyword",
    values: [...spec.values].sort(),
    modifiers: [...(spec.modifiers ?? [])].sort(),
    maxParts: spec.maxParts ?? 1,
    allowsLength: spec.allowsLength ?? false,
    forms: [...(spec.forms ?? [])].sort(),
  };
}

let checkoutShapes: TagShapes;
let accountShapes: TagShapes;

beforeAll(() => {
  checkoutShapes = readExtensionTagShapes("checkout");
  accountShapes = readExtensionTagShapes("customer-account");
}, DRIFT_TIMEOUT);

describe("the tag list", () => {
  const packageTags = [...new Set([...readExtensionTags("checkout"), ...readExtensionTags("customer-account")])].sort();
  const drawn = EXTENSION_ELEMENT_CLASSES.map((elementClass) => elementClass.spec.tag);

  it("is the package's tags, drawn or still waiting", () => {
    const accounted = [...drawn, ...NOT_DRAWN_YET].sort();
    expect({ missing: difference(packageTags, accounted), extra: difference(accounted, packageTags), overlap: drawn.filter((tag) => NOT_DRAWN_YET.includes(tag)) }).toEqual({
      missing: [],
      extra: [],
      overlap: [],
    });
  });

  it("defines each drawn tag once", () => {
    expect(new Set(drawn).size).toBe(drawn.length);
    expect(drawn.length).toBeGreaterThan(0);
  });
});

describe("props, values, events and slots", () => {
  it.each(EXTENSION_ELEMENT_CLASSES.map((elementClass) => [elementClass.spec.tag, elementClass.spec] as const))("%s matches the surfaces that have it", (tag, spec) => {
    const shapesWithTag = [checkoutShapes, accountShapes].flatMap((shapes) => (shapes[tag] ? [shapes[tag]] : []));
    // A customer account tag, such as `s-menu`, is missing from checkout. It has to be in at least one surface.
    expect(shapesWithTag.length, `${tag} is missing from both surfaces`).toBeGreaterThan(0);
    for (const shape of shapesWithTag) {
      const packageProps = Object.keys(shape.props);
      const specProps = Object.keys(spec.props);
      expect({ missingProps: difference(packageProps, specProps), extraProps: difference(specProps, packageProps) }).toEqual({ missingProps: [], extraProps: [] });
      for (const name of packageProps) {
        expect(describeSpecProp(spec.props[name]), `${tag} ${name}`).toEqual(shape.props[name]);
      }
      expect([...spec.events].sort()).toEqual(shape.events);
      expect([...spec.slots].sort()).toEqual(shape.slots);
    }
  });
});
