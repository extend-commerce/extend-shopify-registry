import { checkClickableName, checkImageAlt, checkScrollBoxName } from "./check-accessible-names";
import { checkAddressTarget, checkAllowedTags, checkAnnouncementTarget } from "./check-allowed-tags";
import { checkAsyncButtonLoading, checkButtonLabel, checkInteractiveInClickable, checkModalInModal, checkScrollBoxInScrollBox } from "./check-buttons";
import { checkFieldLabel, checkOneSubmit } from "./check-forms";
import { checkIconType } from "./check-icon-type";
import { checkIntercept } from "./check-intercept";
import { checkLiteralText, checkLocaleHtml } from "./check-literal-text";
import { checkMarkup, checkOldReactStyle } from "./check-markup";
import { checkPageRoot } from "./check-page-root";
import { checkSecrets } from "./check-secrets";
import { checkSpinnerName } from "./check-spinner";
import { checkTooltipPair } from "./check-tooltip";
import { type ExtensionCheck } from "./extension-check";

export const EXTENSION_CHECKS: readonly ExtensionCheck[] = [
  checkAnnouncementTarget,
  checkAddressTarget,
  checkAllowedTags,
  checkPageRoot,
  checkMarkup,
  checkOldReactStyle,
  checkIntercept,
  checkButtonLabel,
  checkAsyncButtonLoading,
  checkInteractiveInClickable,
  checkModalInModal,
  checkScrollBoxInScrollBox,
  checkTooltipPair,
  checkImageAlt,
  checkIconType,
  checkFieldLabel,
  checkOneSubmit,
  checkSpinnerName,
  checkLiteralText,
  checkLocaleHtml,
  checkScrollBoxName,
  checkClickableName,
  checkSecrets,
];
