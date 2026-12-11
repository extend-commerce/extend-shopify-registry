import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";

/** Reads the tags written inside the button. A tag in an attribute expression also counts as a child. */
export const checkButtonContent: PosCheck = {
  ruleId: "POS-ACT-05",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => tag.name === "s-button")
      .flatMap((button) => button.children.map((child) => ({ button, child })))
      .map(({ button, child }) => ({
        ruleId: "POS-ACT-05",
        offset: child.offset,
        found: `${describeTag(child)} inside ${describeTag(button)}`,
        message: "An s-button takes plain text only. This button has a component inside it.",
        fixHint: "Keep the text and remove the component. For a custom look with an icon, use s-clickable.",
      })),
};
