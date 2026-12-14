import { describe, expect, it } from "vitest";

import { readExtensionTagShapes } from "@/scripts/read-extension-types.mjs";

import { EXTENSION_ICONS } from "./extension-icons";

const DRIFT_TIMEOUT = 60_000;

describe("the committed extension icon list against the installed @shopify/ui-extensions", () => {
  it.each(["checkout", "customer-account"] as const)("is the list of s-icon type on %s", (surface) => {
    const shapes = readExtensionTagShapes(surface);

    expect([...EXTENSION_ICONS].sort()).toEqual([...shapes["s-icon"].props.type.values].sort());
  }, DRIFT_TIMEOUT);

  it.each([
    ["s-badge", "icon"],
    ["s-text-field", "icon"],
    ["s-number-field", "icon"],
  ])("is also the list of %s %s", (tag, prop) => {
    const shapes = readExtensionTagShapes("checkout");

    expect([...EXTENSION_ICONS].sort()).toEqual([...shapes[tag].props[prop].values].sort());
  }, DRIFT_TIMEOUT);
});
