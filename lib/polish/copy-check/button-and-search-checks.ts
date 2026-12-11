import { MASK } from "./scrub-text";
import {
  BUTTON_MODIFIERS_BEFORE_A_VERB,
  BUTTON_STARTS_THAT_ARE_NOT_VERBS,
  COMMON_ADMIN_WORDS,
  STRONG_VERBS,
  WEAK_OR_PASSIVE_BUTTON_STARTS,
} from "./word-lists";
import { getWords } from "./text-parts";
import { type CopyCheck, type RuleViolation } from "./types";

function getButtonWords(prose: string): string[] {
  return getWords(prose).map(({ word }) => word.toLowerCase());
}

function isNounWithoutVerbUse(word: string): boolean {
  return COMMON_ADMIN_WORDS.has(word) && !STRONG_VERBS.has(word);
}

export const checkButtonStartsWithActiveVerb: CopyCheck = ({ text, role }) => {
  if (role !== "button") return [];
  const firstWord = getButtonWords(text.withoutNames)[0];
  if (!firstWord || !WEAK_OR_PASSIVE_BUTTON_STARTS.has(firstWord)) return [];
  return [
    {
      message: `The button starts with "${firstWord}", which is not a strong verb in active voice.`,
      fixHint: "Start with the verb for what happens: \"Add product\", not \"Click to add a product\".",
    },
  ];
};

const BUTTONS_THAT_NAME_NO_ACTION = /^(?:ok|submit)$/i;

export const checkButtonNamesTheAction: CopyCheck = ({ text, role }) => {
  if (role !== "button" || !BUTTONS_THAT_NAME_NO_ACTION.test(text.original.trim())) return [];
  return [
    {
      message: `The button says "${text.original.trim()}", which does not say what will happen.`,
      fixHint: "Name the action: Save customer, Process payment.",
    },
  ];
};

const BUTTON_ENDING_PUNCTUATION = /[.!?:;,]["”’)]*\s*$|(?:\.{3}|…)\s*$/;

export const checkButtonLabelForm: CopyCheck = ({ text, role }) => {
  if (role !== "button") return [];
  const violations: RuleViolation[] = [];
  const buttonWords = getButtonWords(text.withoutNames);
  const firstWord = buttonWords[0];
  if (firstWord && (BUTTON_STARTS_THAT_ARE_NOT_VERBS.has(firstWord) || isNounWithoutVerbUse(firstWord))) {
    violations.push({
      message: `The button starts with "${firstWord}", which is not a verb.`,
      fixHint: "Start with a strong verb that says what will happen: \"Create order\", not \"New order\".",
    });
  }
  if (BUTTON_ENDING_PUNCTUATION.test(text.original)) {
    violations.push({
      message: "The button label ends with punctuation.",
      fixHint: "Remove the punctuation from the label.",
    });
  }
  const article = buttonWords.find((word) => word === "the" || word === "a" || word === "an");
  if (article) {
    violations.push({
      message: `The button label has the article "${article}".`,
      fixHint: "Drop needless articles: \"Add tags\", not \"Add the tags\".",
    });
  }
  return violations;
};

export const checkMenuActionOrder: CopyCheck = ({ text, role }) => {
  if (role !== "button") return [];
  const buttonWords = getButtonWords(text.withoutNames);
  const firstWord = buttonWords[0];
  const lastWord = buttonWords[buttonWords.length - 1];
  if (buttonWords.length < 2 || !firstWord || !lastWord) return [];
  const isNounThenVerb =
    !STRONG_VERBS.has(firstWord) &&
    !BUTTON_MODIFIERS_BEFORE_A_VERB.has(firstWord) &&
    !BUTTON_STARTS_THAT_ARE_NOT_VERBS.has(firstWord) &&
    STRONG_VERBS.has(lastWord);
  if (!isNounThenVerb) return [];
  return [
    {
      message: `"${text.original}" puts the noun before the verb.`,
      fixHint: `Write the verb first: "${lastWord[0].toUpperCase()}${lastWord.slice(1)} ${buttonWords.slice(0, -1).join(" ")}".`,
    },
  ];
};

const SEARCH_VERB_START = /^\s*(?:search|searching|find|looking for|look up)\b/i;
const SEARCH_INSTRUCTION_START = /^\s*(?:type|enter|start typing)\b.*\bsearch/i;

export const checkSearchPlaceholder: CopyCheck = ({ text, role }) => {
  if (role !== "placeholder") return [];
  const original = text.original.trim();
  if (!SEARCH_VERB_START.test(original) && !SEARCH_INSTRUCTION_START.test(original)) return [];
  // A code placeholder such as ${resource.plural} is masked and counts as the thing searched.
  const hasSearchPlusThing = new RegExp(`^Search\\s+(?!for\\b|by\\b|all\\b)[A-Za-z${MASK}]`).test(text.withoutCode.trim());
  if (hasSearchPlusThing) return [];
  return [
    {
      message: `"${original}" is not a verb plus the thing searched.`,
      fixHint: "Write \"Search\" and the plural thing: \"Search orders\". Not \"Searching all orders\", \"Find orders\", \"Search for orders\" or \"Search\" alone.",
    },
  ];
};
