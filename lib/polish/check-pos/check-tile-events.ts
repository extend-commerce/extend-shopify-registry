import { type PosCheck, type PosRawFlag } from "./pos-check";

const EVENT_ATTRIBUTE = /^on[A-Za-z]/;

export const checkTileEvents: PosCheck = {
  ruleId: "POS-TIL-06",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => tag.name === "s-tile")
      .flatMap((tag) => tag.attributes)
      .filter((attribute) => EVENT_ATTRIBUTE.test(attribute.name) && attribute.name.toLowerCase() !== "onclick")
      .map((attribute) => ({
        ruleId: "POS-TIL-06",
        offset: attribute.offset,
        found: attribute.name,
        message: "A tile takes taps and a long press only. It has no swipe, drag or other gesture.",
        fixHint: "Use onClick. Put anything else in the modal the tile opens.",
      })),
};
