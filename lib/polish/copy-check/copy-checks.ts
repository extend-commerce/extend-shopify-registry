import {
  checkButtonLabelForm,
  checkButtonNamesTheAction,
  checkButtonStartsWithActiveVerb,
  checkMenuActionOrder,
  checkSearchPlaceholder,
} from "./button-and-search-checks";
import {
  checkBold,
  checkLinkPunctuation,
  checkLinkText,
  checkListForm,
} from "./markup-checks";
import {
  checkDateForm,
  checkCurrencyCodePlacement,
  checkNumberForm,
  checkRangeForm,
  checkRelativeTimestamps,
  checkTimeForm,
  checkUnitForm,
} from "./number-and-time-checks";
import {
  checkAmpersands,
  checkColonAfterGroupLeadIn,
  checkColonsAndSemicolons,
  checkCurlyQuotes,
  checkDashes,
  checkEllipsisCharacter,
  checkEllipsisInLoadingText,
  checkEllipsisInPlaceholder,
  checkExclamationMarks,
  checkHeadingForm,
  checkOxfordComma,
  checkPeriodsInSingleSentences,
  checkQuestionMarks,
} from "./punctuation-checks";
import {
  checkAmericanSpelling,
  checkContractions,
  checkCountryNames,
  checkHyphens,
  checkProperNames,
  checkSentenceCase,
} from "./spelling-and-case-checks";
import {
  checkGeneralisedSuccess,
  checkHumourAndIdioms,
  checkMerchantInputQuotes,
  checkScaryErrorWords,
} from "./tone-checks";
import { type CopyCheck } from "./types";
import { findAppWordSynonyms } from "./word-list-checks";

// One check per `lint` rule in the copy rules. A test fails when a lint rule has no
// entry here, so a new lint rule can never go unchecked.
export const COPY_CHECKS = {
  "VOI-04": checkGeneralisedSuccess,
  "CON-03": ({ text, appWordList }) => findAppWordSynonyms(text, appWordList),
  "CON-04": checkButtonStartsWithActiveVerb,
  "CON-09": checkLinkText,
  "CON-10": checkLinkPunctuation,
  "GRM-01": checkAmericanSpelling,
  "GRM-02": checkSentenceCase,
  "GRM-03": checkProperNames,
  "GRM-04": checkContractions,
  "GRM-05": checkBold,
  "GRM-06": checkHeadingForm,
  "GRM-07": checkPeriodsInSingleSentences,
  "GRM-08": checkExclamationMarks,
  "GRM-09": checkQuestionMarks,
  "GRM-10": checkColonsAndSemicolons,
  "GRM-11": checkAmpersands,
  "GRM-12": checkOxfordComma,
  "GRM-13": checkCurlyQuotes,
  "GRM-14": checkEllipsisCharacter,
  "GRM-15": checkDashes,
  "GRM-16": checkHyphens,
  "GRM-17": checkMerchantInputQuotes,
  "GRM-18": checkNumberForm,
  "GRM-19": checkDateForm,
  "GRM-20": checkTimeForm,
  "GRM-21": checkRelativeTimestamps,
  "GRM-22": checkCurrencyCodePlacement,
  "GRM-23": checkUnitForm,
  "GRM-24": checkRangeForm,
  "GRM-27": checkCountryNames,
  "WRD-03": checkEllipsisInLoadingText,
  "WRD-10": checkSearchPlaceholder,
  "ACT-09": checkButtonLabelForm,
  "ACT-14": checkMenuActionOrder,
  "TAB-15": checkListForm,
  "FRM-14": checkColonAfterGroupLeadIn,
  "FRM-16": checkEllipsisInPlaceholder,
  "ERR-15": checkScaryErrorWords,
  "ERR-16": checkHumourAndIdioms,
  "POS-ACT-01": checkButtonNamesTheAction,
} satisfies Record<string, CopyCheck>;

export type CopyRuleId = keyof typeof COPY_CHECKS;
