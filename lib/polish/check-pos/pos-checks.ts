import { checkAllowedComponents } from "./check-allowed-components";
import { checkBadgeChildren } from "./check-badge-children";
import { checkEmptyStateGraphic } from "./check-empty-state-graphic";
import { checkLiteralText } from "./check-literal-text";
import { checkModalHeading, checkModalRoot, checkPageSecondaryAction } from "./check-modal-and-page";
import { checkOldReactStyle } from "./check-old-react-style";
import { checkOneMenuItemButton, checkOneTile } from "./check-one-per-target";
import { checkSecrets } from "./check-secrets";
import { checkStackPercentageSize } from "./check-stack-size";
import { checkTargetOnlyApis } from "./check-target-apis";
import { checkTileEvents } from "./check-tile-events";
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
  checkStackPercentageSize,
  checkBadgeChildren,
  checkEmptyStateGraphic,
];
