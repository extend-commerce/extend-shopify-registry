import { CURRENCY_CODES, UNIT_ABBREVIATIONS } from "./word-lists";
import { type CopyCheck, type RuleViolation } from "./types";

const MONTH = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const WEEKDAY = "(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*";
const CLOCK_TIME = "\\d{1,2}:\\d{2}";
const CURRENCY_CODE_ALTERNATIVES = CURRENCY_CODES.join("|");
const UNIT_ALTERNATIVES = UNIT_ABBREVIATIONS.join("|");

const NUMBER_WORDS = [
  "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen",
  "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "thirty", "forty", "fifty",
  "sixty", "seventy", "eighty", "ninety", "hundred", "thousand", "million",
];
const NUMBER_WORD_PATTERN = new RegExp(`(?<![-\\w])(?:${NUMBER_WORDS.join("|")})(?![-\\w])`, "gi");
const WORDS_BEFORE_AN_IDENTIFIER = /(?:order|invoice|id|sku|code|ticket|reference|ref|number|no|phone|zip|postal|pin|tracking|account)\s*[:#.]?\s*$/i;
const FIRST_YEAR = 1900;
const LAST_YEAR = 2100;

function findNumberWords(prose: string): RuleViolation[] {
  return [...prose.matchAll(NUMBER_WORD_PATTERN)].map((match) => ({
    message: `"${match[0]}" is a number written as a word.`,
    fixHint: "Use numerals: \"You have 5 orders to fulfill\", not \"five orders\".",
  }));
}

function isYear(digits: string): boolean {
  const value = Number(digits);
  return digits.length === 4 && value >= FIRST_YEAR && value <= LAST_YEAR;
}

function findNumbersWithoutCommas(prose: string): RuleViolation[] {
  const longNumbers = prose.matchAll(/(?<![\w#.,\-+/])(\d{4,})(?:\.\d+)?(?![\w,]|-\d|\.\d+\.)/g);
  return [...longNumbers]
    .filter((match) => !isYear(match[1]))
    .filter((match) => !WORDS_BEFORE_AN_IDENTIFIER.test(prose.slice(0, match.index ?? 0)))
    .map((match) => ({
      message: `"${match[0]}" has four or more digits and no commas.`,
      fixHint: `Write "${Number(match[1]).toLocaleString("en-US")}".`,
    }));
}

function findShortenedNumbers(prose: string): RuleViolation[] {
  return [...prose.matchAll(/\b\d+(?:\.\d+)?\s?[kK]\b|\b\d+(?:\.\d+)?[MB]\b/g)].map((match) => ({
    message: `"${match[0]}" is a shortened number.`,
    fixHint: "Write the full number with commas: \"12,000\", not \"12 k\".",
  }));
}

export const checkNumberForm: CopyCheck = ({ text }) => [
  ...findNumberWords(text.withoutQuotes),
  ...findNumbersWithoutCommas(text.withoutQuotes),
  ...findShortenedNumbers(text.withoutQuotes),
];

type PatternProblem = { pattern: RegExp; describe: (matched: string) => string; fixHint: string };

function findPatternProblems(prose: string, problems: PatternProblem[]): RuleViolation[] {
  return problems.flatMap(({ pattern, describe, fixHint }) =>
    [...prose.matchAll(pattern)].map((match) => ({ message: describe(match[0].trim()), fixHint })),
  );
}

const NUMERIC_DATE_FIX = "Use the month's full name, or three letters if space is tight: \"December 11, 2024\" or \"Dec 11, 2024\".";

const DATE_PROBLEMS: PatternProblem[] = [
  ...[/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g, /\b\d{4}-\d{2}-\d{2}\b/g, /\b\d{1,2}\.\d{1,2}\.\d{4}\b/g].map((pattern) => ({
    pattern,
    describe: (matched: string) => `"${matched}" is a date written with numerals only.`,
    fixHint: NUMERIC_DATE_FIX,
  })),
  ...[new RegExp(`\\b${MONTH}\\.? \\d{1,2}(?:st|nd|rd|th)\\b`, "g"), new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)(?: of)? ${MONTH}\\b`, "g")].map(
    (pattern) => ({
      pattern,
      describe: (matched: string) => `"${matched}" has an ordinal indicator.`,
      fixHint: "Drop 1st, 2nd, 3rd and 4th from dates: \"January 23–April 1\".",
    }),
  ),
  {
    pattern: new RegExp(`\\b\\d{1,2} ${MONTH} \\d{4}\\b`, "g"),
    describe: (matched) => `"${matched}" puts the day before the month.`,
    fixHint: "Write month, day, year: \"Dec 11, 2024\".",
  },
  {
    pattern: new RegExp(`\\b${MONTH} \\d{1,2}, [’']\\d{2}\\b`, "g"),
    describe: (matched) => `"${matched}" shortens the year.`,
    fixHint: "Write the full year: \"December 11, 2024\".",
  },
  {
    pattern: /\bSept\b/g,
    describe: (matched) => `"${matched}" is a four-letter month.`,
    fixHint: "Use the full month name or three letters: \"September\" or \"Sep\".",
  },
];

export const checkDateForm: CopyCheck = ({ text }) => findPatternProblems(text.withoutQuotes, DATE_PROBLEMS);

const TWENTY_FOUR_HOUR_TIME = new RegExp(`\\b(?:1[3-9]|2[0-3]|0\\d):[0-5]\\d\\b(?!\\s?(?:am|pm)\\b)`, "g");
const MERIDIEM = /\b(\d{1,2}(?::\d{2})?)(\s?)(am|pm|AM|PM|Am|Pm|aM|pM|[AaPp]\.[Mm]\.)(?![A-Za-z])/g;
const DATE_JOINED_TO_TIME_BY_COMMA = new RegExp(
  `\\b(?:${MONTH}\\.? \\d{1,2}(?:, \\d{4})?|${WEEKDAY}|Today|Yesterday|Tomorrow),?\\s+(?=${CLOCK_TIME})`,
  "g",
);
const TIME_THEN_DATE = new RegExp(`${CLOCK_TIME}\\s?(?:am|pm)?,\\s*${MONTH}\\b`, "gi");

const TIME_PROBLEMS: PatternProblem[] = [
  {
    pattern: TWENTY_FOUR_HOUR_TIME,
    describe: (matched) => `"${matched}" is a 24-hour time.`,
    fixHint: "Use the 12-hour clock with a lowercase am or pm after a space: \"12:35 pm\".",
  },
  ...[DATE_JOINED_TO_TIME_BY_COMMA, TIME_THEN_DATE].map((pattern) => ({
    pattern,
    describe: (matched: string) => `"${matched}" joins a date and a time without "at".`,
    fixHint: "Join date and time with the word \"at\": \"Yesterday at 10:30 am\", \"Aug 14 at 10:30 am\".",
  })),
];

function findWrongMeridiems(prose: string): RuleViolation[] {
  return [...prose.matchAll(MERIDIEM)]
    .filter((match) => !(match[2] === " " && (match[3] === "am" || match[3] === "pm")))
    .map((match) => ({
      message: `"${match[0]}" writes am or pm the wrong way.`,
      fixHint: `Write "${match[1]} ${match[3].replace(/\./g, "").toLowerCase()}": lowercase, with a space before am or pm.`,
    }));
}

export const checkTimeForm: CopyCheck = ({ text }) => [
  ...findPatternProblems(text.withoutQuotes, TIME_PROBLEMS),
  ...findWrongMeridiems(text.withoutQuotes),
];

const ABBREVIATED_AGO = /\b\d+\s?(?:mins?|hrs?|secs?|[hmsdw])\s?ago\b/gi;
const VAGUE_AGO = /\b(?:an? (?:second|minute|hour|day|week|month|year)|a few (?:seconds|minutes|hours|days)|several \w+|moments?) ago\b/gi;
const DAYS_OR_MORE_AGO = /\b\d+ (?:days?|weeks?|months?|years?) ago\b/gi;

export const checkRelativeTimestamps: CopyCheck = ({ text }) => {
  const prose = text.withoutQuotes;
  const patterns = [ABBREVIATED_AGO, VAGUE_AGO, DAYS_OR_MORE_AGO];
  return patterns.flatMap((pattern) =>
    [...prose.matchAll(pattern)].map((match) => ({
      message: `"${match[0]}" is not one of Shopify's timestamp formats.`,
      fixHint: "Use \"Just now\", \"13 minutes ago\", \"Yesterday at 10:30 am\", \"Friday at 10:30 am\", \"Aug 14 at 10:30 am\" or \"Aug 14, 2016\".",
    })),
  );
};

const CURRENCY_BEFORE_AMOUNT = new RegExp(
  `\\b(?:${CURRENCY_CODE_ALTERNATIVES})\\s?[$€£]?\\s?\\d[\\d,.]*|\\b(?:US|CA|AU|NZ|HK|C|A)\\$\\s?\\d[\\d,.]*|\\b[A-Z]{3}\\$\\d[\\d,.]*`,
  "g",
);

export const checkCurrencyCodePlacement: CopyCheck = ({ text }) =>
  [...text.withoutQuotes.matchAll(CURRENCY_BEFORE_AMOUNT)].map((match) => ({
    message: `"${match[0]}" puts the currency code before the amount.`,
    fixHint: "Put the code after the amount: \"$10,000 USD\", not \"USD$10,000\".",
  }));

const UNIT_WITHOUT_SPACE = new RegExp(`\\b\\d+(?:\\.\\d+)?(?:${UNIT_ALTERNATIVES}|lbs)\\b`, "g");
const PLURAL_UNIT = /\b\d+(?:\.\d+)?\s?(?:lbs|ozs|kgs|mls|cms|mms|kms|mgs)\b/gi;
const FRACTION_WITH_UNIT = new RegExp(`(?:\\b\\d+\\/\\d+|[½¼¾⅓⅔])\\s?(?:${UNIT_ALTERNATIVES}|in)\\b`, "g");
const UNIT_REPEATED_IN_SERIES = new RegExp(
  `\\b\\d+(?:\\.\\d+)?\\s?(${UNIT_ALTERNATIVES}|in)\\s?[x×]\\s?\\d+(?:\\.\\d+)?\\s?\\1\\b`,
  "g",
);
const SPACED_SLASH_PRICE = /[$€£]\d[\d,.]*(?: \/|\/ )/g;

export const checkUnitForm: CopyCheck = ({ text }) => {
  const prose = text.withoutQuotes;
  const problems: [RegExp, string, string][] = [
    [UNIT_WITHOUT_SPACE, "has no space before the unit", "Put a space between the number and the unit: \"3.4 lb\"."],
    [PLURAL_UNIT, "pluralizes a unit", "Do not pluralize a unit: \"4 lb\", \"11 ml\"."],
    [FRACTION_WITH_UNIT, "uses a fraction", "Use decimals, not fractions: \"2.375 lb\"."],
    [UNIT_REPEATED_IN_SERIES, "repeats the unit in a series", "Put one unit at the end of a series: \"11.875 × 3.375 × 13.625 cm\"."],
    [SPACED_SLASH_PRICE, "has a space beside the slash in a price per unit", "Write \"$100/m\" with no spaces around the slash."],
  ];
  return problems.flatMap(([pattern, reason, fixHint]) =>
    [...prose.matchAll(pattern)].map((match) => ({ message: `"${match[0]}" ${reason}.`, fixHint })),
  );
};

const OPEN_ENDED_PLUS = /(?<!\w)[$€£]?\d[\d,]*(?:\.\d+)?\+(?![\w+])/g;
const COMPARISON_SIGN = /(?<=^|\s)[<>≥≤]=?\s?[$€£]?\d/g;
const OR_LESS = new RegExp(
  `[$€£]?\\d[\\d,]*(?:\\.\\d+)?(?:\\s(?:${CURRENCY_CODE_ALTERNATIVES}))?\\s+or less\\b`,
  "gi",
);

export const checkRangeForm: CopyCheck = ({ text }) => {
  const prose = text.withoutQuotes;
  const upwardRanges = [...prose.matchAll(OPEN_ENDED_PLUS), ...prose.matchAll(COMPARISON_SIGN)].map((match) => ({
    message: `"${match[0].trim()}" writes an open-ended range with a symbol.`,
    fixHint: "Write \"$50.00 and up\" or \"100 or more\".",
  }));
  const downwardRanges = [...prose.matchAll(OR_LESS)].map((match) => ({
    message: `"${match[0]}" leaves a downward range open.`,
    fixHint: "Be specific for a downward range: \"$0.00–$49.99\".",
  }));
  return [...upwardRanges, ...downwardRanges];
};
