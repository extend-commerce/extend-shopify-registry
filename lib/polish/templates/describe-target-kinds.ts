import { findPosTarget, type PosTargetKind } from "../check-pos/pos-targets";
import { readPosDetails, type TemplateEntry } from "./catalogue";

const KIND_LABELS: Record<PosTargetKind, string> = {
  tile: "tile",
  "menu-item": "menu item",
  block: "block",
  modal: "modal",
  background: "background task",
};

function joinWithAnd(words: readonly string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/** What a POS template is made of, in plain words for its gallery card: "Tile and modal". */
export function describeTargetKinds(entry: Extract<TemplateEntry, { surface: "pos" }>): string {
  const labels = readPosDetails(entry).targets.map(({ target }) => {
    const found = findPosTarget(target);
    if (!found) throw new Error(`${target} is not a POS target Polish knows`);
    return KIND_LABELS[found.kind];
  });
  const sentence = joinWithAnd([...new Set(labels)]);
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}
