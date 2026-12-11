import { checkLinkName, checkSpinnerLabel, checkSwitchLabel } from "./check-accessible-names";
import { checkAllowedComponents } from "./check-allowed-components";
import { checkBadgeChildren } from "./check-badge-children";
import { checkBlockSecondaryAction, checkIconInText } from "./check-block-markup";
import { checkButtonContent } from "./check-button-content";
import { checkButtonLoading } from "./check-button-loading";
import { checkEmptyStateGraphic } from "./check-empty-state-graphic";
import { checkFieldAccessory } from "./check-field-accessory";
import { checkIconType } from "./check-icon-type";
import { checkLiteralText } from "./check-literal-text";
import { checkModalHeading, checkModalRoot, checkPageSecondaryAction } from "./check-modal-and-page";
import { checkModalCommand } from "./check-modal-command";
import { checkNoCss } from "./check-no-css";
import { checkOldReactStyle } from "./check-old-react-style";
import { checkOneMenuItemButton, checkOneTile } from "./check-one-per-target";
import { checkSecrets } from "./check-secrets";
import { checkStackPercentageSize } from "./check-stack-size";
import { checkTargetOnlyApis } from "./check-target-apis";
import { checkTileEvents } from "./check-tile-events";
import { checkTimeValue } from "./check-time-value";
import { type PosCheck } from "./pos-check";

export const POS_CHECKS: readonly PosCheck[] = [
  checkAllowedComponents,
  checkOneTile,
  checkOneMenuItemButton,
  checkTargetOnlyApis,
  checkSecrets,
  checkOldReactStyle,
  checkTileEvents,
  checkModalHeading,
  checkPageSecondaryAction,
  checkModalRoot,
  checkLiteralText,
  checkButtonLoading,
  checkButtonContent,
  checkModalCommand,
  checkBlockSecondaryAction,
  checkIconInText,
  checkTimeValue,
  checkFieldAccessory,
  checkNoCss,
  checkIconType,
  checkSpinnerLabel,
  checkSwitchLabel,
  checkLinkName,
  checkStackPercentageSize,
  checkBadgeChildren,
  checkEmptyStateGraphic,
];
