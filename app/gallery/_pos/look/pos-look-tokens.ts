// Every look value of the POS previewer lives here and nowhere else. Sizes are in points, which the
// previewer draws as CSS pixels. Shopify publishes no POS sizes, so each value says where it came from.

const SHOPIFY_SCREENSHOT_DIRECTORY = "packages/ui-extensions/docs/surfaces/point-of-sale/screenshots/";
const RESEARCH_NOTE = "Taken from the pos-look research note, not measured again.";
const NOBODY_MEASURED = "Nobody measured it.";

export type TokenBasis = "measured" | "guessed" | "device";

/** A number is points and is drawn as CSS pixels. A string is a ready CSS value, such as a colour or a font weight. */
export type LookTokenValue = number | string;

export interface LookToken {
  readonly value: LookTokenValue;
  readonly basis: TokenBasis;
  /** For `measured`, the repo path of the Shopify screenshot. For `device`, a description of the device screenshot. For `guessed`, what the guess rests on. */
  readonly source: string;
  readonly note?: string;
}

export const CALIBRATION: { readonly device: string; readonly date: string | null } = { device: "none", date: null };

export function screenshotPath(fileName: string): string {
  return `${SHOPIFY_SCREENSHOT_DIRECTORY}${fileName}`;
}

function measured(value: LookTokenValue, fileName: string, note?: string): LookToken {
  return { value, basis: "measured", source: screenshotPath(fileName), ...(note ? { note } : {}) };
}

function guessed(value: LookTokenValue, source: string, note?: string): LookToken {
  return { value, basis: "guessed", source, ...(note ? { note } : {}) };
}

export const POS_LOOK_TOKENS = {
  // Light palette, read from the pixels of Shopify's component screenshots.
  "color.text": measured("#050506", "section-default.png"),
  "color.text-secondary": measured("#3e414c", "section-default.png"),
  "color.field-label": measured("#676d7e", "text-field-default.png", "The research note lists the field label as #3e414c. The pixels say #676d7e."),
  "color.text-hint": measured("#818798", "text-field-default.png"),
  "color.action": measured("#004dff", "emptystate-default.png"),
  "color.link": measured("#003dca", "section-default.png"),
  "color.surface": measured("#fcfcfd", "section-default.png", "Cards in Shopify's images are this near-white, not pure white."),
  "color.border": measured("#e0e2e6", "section-default.png"),
  "color.secondary-fill": measured("#d5d7dd", "button-default.png"),
  "color.field-fill": measured("#eeeff1", "text-field-default.png"),
  "color.neutral-fill": measured("#eeeff1", "badge-default.png"),
  "color.neutral-text": measured("#3e414c", "badge-default.png"),
  "color.success-fill": measured("#cbf4c6", "badge-default.png"),
  "color.success-text": measured("#356530", "badge-default.png"),
  "color.info-fill": measured("#8fcbff", "badge-default.png"),
  "color.info-text": measured("#0032a6", "badge-default.png"),
  "color.warning-fill": measured("#feeecd", "badge-default.png"),
  "color.warning-text": measured("#c78705", "badge-default.png"),
  "color.critical-fill": measured("#f7d7d4", "badge-default.png"),
  "color.critical-text": measured("#ce2717", "badge-default.png"),
  "color.accent-fill": measured("#c2e3ff", "tile-default.png"),
  "color.accent-border": measured("#0066ff", "tile-default.png"),
  "color.accent-text": measured("#003dca", "tile-default.png"),
  "color.pressed-fill": measured("#eeeff1", "clickable-default.png"),
  "color.touch-circle": measured("#cbe5fc", "clickable-default.png"),
  "color.skeleton": measured("#d9dbde", "embed-default.png"),
  "color.spinner-track": measured("#eeeff1", "spinner-default.png"),
  "color.spinner-segment": measured("#191b1f", "spinner-default.png"),
  "color.text-subdued": guessed("#3e414c", "Subdued text is taken to be the secondary text colour measured in section-default.png.", "Shopify's s-text image shows only base and strong."),
  "color.text-strong": guessed("#050506", "Strong text is taken to be the primary text colour measured in section-default.png.", "Shopify's s-text image shows only base and strong."),
  "color.caution-fill": guessed("#feeecd", "The caution tone is in the types but no image shows it. It borrows the warning fill.", NOBODY_MEASURED),
  "color.caution-text": guessed("#c78705", "The caution tone is in the types but no image shows it. It borrows the warning text.", NOBODY_MEASURED),
  "color.shadow": guessed("rgba(0, 0, 0, 0.14)", "Shopify's cards cast a soft shadow. The colour and spread are read by eye.", NOBODY_MEASURED),

  // The native screens around an extension. Shopify's screenshots of them are dark only, so these light values are guesses.
  // The dark values are in DARK_LOOK_TOKENS.
  "color.host-page": guessed("#eeeff1", "No light screen is pictured. It borrows the field fill.", NOBODY_MEASURED),
  "color.host-panel": guessed("#fcfcfd", "No light screen is pictured. It borrows the card surface.", NOBODY_MEASURED),
  "color.host-control": guessed("#eeeff1", "No light screen is pictured. It borrows the field fill.", NOBODY_MEASURED),
  "color.host-dot-inactive": guessed("#d5d7dd", "No light screen is pictured. It borrows the secondary button fill.", NOBODY_MEASURED),
  "color.device-frame": measured("#101010", "smart-grid.png", "The iPad's bezel, the same in both modes."),

  // Spacing keywords. Only `small` and `base` are anchored: 8 and 16 are the gaps and insets that Shopify's images show.
  "space.small-500": guessed(1, NOBODY_MEASURED),
  "space.small-400": guessed(2, NOBODY_MEASURED),
  "space.small-300": guessed(3, NOBODY_MEASURED),
  "space.small-200": guessed(4, NOBODY_MEASURED),
  "space.small-100": guessed(6, NOBODY_MEASURED),
  "space.small": guessed(8, "The gap between stacked buttons in button-default.png is 8 points."),
  "space.base": guessed(16, "The inset of a card in section-default.png is 16 points."),
  "space.large": guessed(24, NOBODY_MEASURED),
  "space.large-100": guessed(32, NOBODY_MEASURED),
  "space.large-200": guessed(40, NOBODY_MEASURED),
  "space.large-300": guessed(48, NOBODY_MEASURED),
  "space.large-400": guessed(56, NOBODY_MEASURED),
  "space.large-500": guessed(64, NOBODY_MEASURED),

  // Shapes and sizes.
  "radius.control": measured(8, "button-default.png", "Buttons and fields share it. 16 pixels in the 2x image."),
  "radius.card": measured(16, "section-default.png", "Read from how far the top edge sits from the corner, 32 pixels in the 2x image."),
  "radius.pill": measured(999, "badge-default.png", "Badges are fully rounded."),
  "size.card-padding-inline": measured(16, "section-default.png"),
  "size.card-header-height": measured(45, "section-default.png", "From the card's top edge to the divider under its heading."),
  "size.divider": measured(1, "section-default.png", "A 2 pixel line in the 2x image."),
  "size.page-header-height": measured(47, "page-default.png", "From the sheet's top edge to the divider under the title."),
  "size.block-header-height": measured(45, "pos-block-default.png", "From the card's top edge to the divider under the app row."),
  "size.app-icon": measured(17, "pos-block-default.png", RESEARCH_NOTE),
  "size.icon": measured(16, "icon-default.png", RESEARCH_NOTE),
  "size.button-height": measured(48, "button-default.png"),
  "size.button-gap": measured(8, "button-default.png"),
  "size.field-height": measured(61, "text-field-default.png"),
  "size.text-area-height": measured(112, "text-area-default.png"),
  "size.search-height": measured(48, "search-field-default.png", RESEARCH_NOTE),
  "size.switch-width": measured(40, "switch-default.png", RESEARCH_NOTE),
  "size.switch-height": measured(24, "switch-default.png", RESEARCH_NOTE),
  "size.badge-height": guessed(24, "The badge image is zoomed about 1.5 times: its text is far larger than in other images. The 37 points read from it are too big.", NOBODY_MEASURED),
  "size.badge-padding-inline": guessed(10, "Taken from the badge image's ratio of side padding to text height.", NOBODY_MEASURED),
  "size.banner-height": measured(54, "banner-default.png"),
  "size.choice-row-pitch": measured(37, "choicelist-default.png", RESEARCH_NOTE),
  "size.choice-radio": measured(16, "choicelist-default.png", RESEARCH_NOTE),
  "size.tabs-height": measured(39, "tab-default.png"),
  "size.tabs-inset": measured(3, "tab-default.png", "The white pill sits 6 pixels inside the track in the 2x image."),
  "size.tile-width": measured(171, "tile-default.png", RESEARCH_NOTE),
  "size.tile-height": measured(107, "tile-default.png", RESEARCH_NOTE),
  "size.empty-state-width": measured(358, "emptystate-default.png", "The primary button fills the component, so its width gives the component's."),
  "size.list-row-min-height": guessed(56, "Shopify's performance page asks for 44 point touch targets. A row with a title and a second line needs more.", NOBODY_MEASURED),
  "size.page-content-padding": measured(16, "cart-lineitem-action.png", "The content sits 16 points in from the card's edges, below the header and above its bottom edge. Read at the scale of device.ipad-width."),
  "size.page-column-gap": measured(24, "customer-details-block.png", "From the content column to the aside column, 24.4 points. The aside is half as wide as the content, with that gap between them."),
  "size.page-close-icon": measured(22, "cart-lineitem-action.png", "The close X is 13 points across. Our glyph fills 14 of its 24 units, so its box is 22."),
  "size.tabs-radius": guessed(8, NOBODY_MEASURED),
  "size.tab-radius": guessed(6, NOBODY_MEASURED),

  // Actions, feedback and media.
  "color.on-action": measured("#ffffff", "button-default.png", "The label on the primary button."),
  "color.action-border": measured("#3270ff", "button-default.png", "The primary button's lighter edge, 3 pixels wide in the 2x image."),
  "color.button-critical": guessed("#ce2717", "Shopify shows no critical button. It is the critical text colour.", NOBODY_MEASURED),
  "color.button-warning": guessed("#c78705", "Shopify shows no warning button. It is the warning text colour.", NOBODY_MEASURED),
  "color.button-caution": guessed("#c78705", "Shopify shows no caution button. It borrows the warning text colour.", NOBODY_MEASURED),
  "color.modal-bar-neutral": guessed("#818798", "Shopify shows only the info modal, whose top bar is blue. The hint text colour stands in for a neutral one.", NOBODY_MEASURED),
  "color.scrim": guessed("rgba(5, 5, 6, 0.4)", "Shopify's modal image has no backdrop.", NOBODY_MEASURED),
  "radius.button": measured(15, "button-default.png", "Read from how far the first row of the corner sits from the edge: 25 pixels in the 2x image."),
  "radius.banner": measured(14, "banner-default.png", "Same method as the button: 22 pixels in the 2x image."),
  "radius.tile": measured(16, "tile-default.png", "Same method as the button: 26 pixels in the 2x image."),
  "radius.box": measured(10, "clickable-default.png", "The card of a box, read the same way: 15 pixels in the 2x image."),
  "radius.image": measured(14, "image-default.png", "The placeholder's corners: 22 pixels in the 2x image."),
  "radius.embed": measured(18, "embed-default.png", "Same method as the button: 30 pixels in the 2x image."),
  "size.button-border": measured(1.5, "button-default.png", "The primary button's edge, 3 pixels in the 2x image."),
  "size.modal-width": measured(311, "modal-default.png", "The modal image is zoomed about 1.1 times against the button image, so this may be 10 percent too big."),
  "size.modal-bar": measured(3, "modal-default.png", "The blue bar on top of the card."),
  "size.modal-action-height": measured(52, "modal-default.png", "From the divider to the card's bottom edge."),
  "size.modal-padding": guessed(24, "Read by eye from the gap between the card's edge and its text.", NOBODY_MEASURED),
  "size.banner-icon": measured(16, "banner-default.png"),
  "size.banner-inset": measured(19, "banner-default.png", "The icon's inset and the gap before the text are both 38 pixels in the 2x image."),
  "size.spinner-width": measured(80, "spinner-default.png"),
  "size.spinner-bar-height": measured(8, "spinner-default.png"),
  "size.spinner-gap": measured(12, "spinner-default.png", "The bars are 20 points apart and 8 points tall."),
  "size.touch-circle": measured(46, "clickable-default.png", "The light blue circle under a finger, 91 pixels in the 2x image."),
  "size.tile-icon": measured(13, "tile-default.png"),
  "size.tile-padding": measured(13, "tile-default.png", "From the tile's edge to its icon and text: 26 pixels in the 2x image."),
  "size.tile-border": measured(1.5, "tile-default.png", "The accent tile's edge, 3 pixels in the 2x image."),
  "size.embed-padding": measured(31, "embed-default.png"),
  "size.embed-icon": measured(32, "embed-default.png"),
  "size.embed-bar-thick": measured(18, "embed-default.png"),
  "size.embed-bar-thin": measured(11, "embed-default.png"),
  "size.embed-bar-gap": measured(12, "embed-default.png"),
  "size.embed-group-gap": measured(26, "embed-default.png"),
  "size.image-placeholder-ratio": measured("2.57", "image-default.png", "Width over height of the placeholder."),
  "size.image-placeholder-icon": measured(72, "image-default.png"),
  "color.qr-light": guessed("#ffffff", "A QR code is dark on light so that it scans. Shopify has no image of one.", NOBODY_MEASURED),
  "size.qr-code": guessed(144, "Shopify has no image of a QR code.", NOBODY_MEASURED),
  "size.icon-small-500": guessed(4, "Shopify's icon image shows only the base size.", NOBODY_MEASURED),
  "size.icon-small-400": guessed(5, "Shopify's icon image shows only the base size.", NOBODY_MEASURED),
  "size.icon-small-300": guessed(6, "Shopify's icon image shows only the base size.", NOBODY_MEASURED),
  "size.icon-small-200": guessed(8, "Shopify's icon image shows only the base size.", NOBODY_MEASURED),
  "size.icon-small-100": guessed(10, "Shopify's icon image shows only the base size.", NOBODY_MEASURED),
  "size.icon-small": guessed(12, "Shopify's icon image shows only the base size.", NOBODY_MEASURED),
  "size.icon-large": guessed(24, "Shopify's icon image shows only the base size.", NOBODY_MEASURED),
  "size.icon-large-100": guessed(32, "Shopify's icon image shows only the base size.", NOBODY_MEASURED),
  "size.icon-large-200": guessed(40, "Shopify's icon image shows only the base size.", NOBODY_MEASURED),
  "size.icon-large-300": guessed(48, "Shopify's icon image shows only the base size.", NOBODY_MEASURED),
  "size.icon-large-400": guessed(56, "Shopify's icon image shows only the base size.", NOBODY_MEASURED),
  "size.icon-large-500": guessed(64, "Shopify's icon image shows only the base size.", NOBODY_MEASURED),
  "icon.stroke-width": guessed("2.25", "Shopify publishes no icon outlines. Ours are redrawn on a 24 unit grid and approximate the line weight of the arrows in icon-default.png.", NOBODY_MEASURED),

  // Type.
  "font.family": guessed('-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif', "Every screenshot is iOS, so the system font.", NOBODY_MEASURED),
  "font.size-body": guessed(17, "The text in section-default.png and page-default.png has the same cap height, about 12.5 points. That fits 17.", "On the temporary page, body text everywhere reads a touch smaller and lighter than in Shopify's screenshots (Hasham, 2026-12-11). Left alone on purpose: the device calibration settles size and weight together."),
  "font.size-small": guessed(14, NOBODY_MEASURED),
  "font.size-tile-heading": guessed(17, "The width of 'Extension title' in tile-default.png fits 17.4 points at weight 600 in the system font, which is body size.", "The first build drew it at 14 and medium weight, which read clearly smaller and lighter than Shopify's image."),
  "font.size-tile-subheading": guessed(16, "The width of 'Subtitle' in tile-default.png fits 15.8 points at weight 400 in the system font.", NOBODY_MEASURED),
  "font.size-modal-title": guessed(20, "The title in modal-default.png is 1.2 times as wide as the same words at body size, while the message under it is the same width as body text.", NOBODY_MEASURED),
  "font.size-heading-2": guessed(28, "In heading-default.png the H2 cap height is 1.7 times the H4's.", "H4 is taken as body size."),
  "font.size-heading-3": guessed(24, "In heading-default.png the H3 cap height is 1.4 times the H4's.", "H4 is taken as body size."),
  "font.size-heading-4": guessed(17, "In heading-default.png the H4 looks like body text."),
  "font.weight-heading-2": guessed("500", "In heading-default.png the H2 strokes look lighter than the H3's.", NOBODY_MEASURED),
  "font.weight-heading-3": guessed("600", "In heading-default.png the H3 is the boldest.", NOBODY_MEASURED),
  "font.weight-heading-4": guessed("400", "In heading-default.png the H4 looks like body text.", NOBODY_MEASURED),
  "font.weight-regular": guessed("400", NOBODY_MEASURED),
  "font.weight-medium": guessed("500", NOBODY_MEASURED),
  "font.weight-strong": guessed("600", NOBODY_MEASURED),
  "font.line-height": guessed("1.3", NOBODY_MEASURED),

  // Motion and states.
  "motion.loading-duration": guessed("1.2s", "A still image shows one frame of Shopify's loading bars, never the movement.", NOBODY_MEASURED),
  "motion.fast": guessed("150ms", NOBODY_MEASURED),
  "state.pressed-opacity": guessed("0.7", NOBODY_MEASURED),
  "state.disabled-opacity": guessed("0.4", NOBODY_MEASURED),
  "state.focus-width": guessed(2, "Drawn in the action colour.", NOBODY_MEASURED),

  // Toast.
  "toast.fill": guessed("#191b1f", "Shopify shows no toast. The dark surface of its iPad screens is borrowed.", NOBODY_MEASURED),
  "toast.text": guessed("#fcfcfd", NOBODY_MEASURED),
  "toast.radius": guessed(12, NOBODY_MEASURED),
  "toast.offset": guessed(24, "Distance from the bottom edge of the screen.", NOBODY_MEASURED),

  // Form fields, choices, switch, calendar and wheels (ticket 41). Boxes and colours are read from the
  // pixels of the 2x images. Type sizes are fitted by text width, since the images use another font.
  "color.text-area-label": measured("#3e414c", "text-area-default.png", "The text area's label is darker than the label of the other fields."),
  "color.search-border": measured("#dbdce1", "search-field-default.png"),
  "color.switch-off-fill": measured("#e0e2e6", "switch-default.png"),
  "color.switch-off-border": measured("#d5d7dd", "switch-default.png"),
  "color.switch-thumb": measured("#ffffff", "switch-default.png"),
  "color.field-error-border": guessed("#ce2717", "No image shows a field with an error. It borrows the critical text colour.", NOBODY_MEASURED),
  "color.field-focus-border": guessed("#004dff", "No image shows a focused field. It borrows the action colour.", NOBODY_MEASURED),
  "color.field-placeholder": guessed("#818798", "No image shows a placeholder in a text field. It borrows the hint colour of the (required) mark.", NOBODY_MEASURED),
  "color.field-details": guessed("#3e414c", "No image shows the details line under a field. It borrows the secondary text colour.", NOBODY_MEASURED),
  "radius.field": measured(12, "text-field-default.png", "A circle fitted to the corner: 13 points for the text field and 11 for the text area. The research note says 8."),
  "radius.search": measured(12, "search-field-default.png", "A circle fitted to the corner."),
  "radius.picker-card": measured(14, "date-picker-default.png", "A circle fitted to the corner: 14.5 points for the calendar and 13 for the wheels."),
  "radius.picker-band": measured(8, "date-spinner-default.png", "A circle fitted to the corner of the highlighted row."),
  "radius.checkbox": guessed(4, "The images only show radios. The multiple-choice square is a guess.", NOBODY_MEASURED),
  "size.field-padding-inline": measured(16, "text-field-default.png", "The label starts 35 pixels in from the outer edge, which is 16 points plus the border."),
  "size.field-border": measured(1, "text-field-default.png", "A 2 pixel line in the 2x image."),
  "size.text-area-padding-block": measured(11, "text-area-default.png", "The label's top sits 15 points below the box's top edge."),
  "size.search-border": measured(1, "search-field-default.png", "A 2 pixel line in the 2x image."),
  "size.search-icon": measured(16, "search-field-default.png", "The magnifier glyph is 28 pixels wide in the 2x image. Our glyph fills 85 percent of its box, so the box is 16 points."),
  "size.search-padding-inline": measured(16, "search-field-default.png", "The magnifier starts 34 pixels in from the outer edge."),
  "size.search-icon-gap": measured(9, "search-field-default.png", "The text starts 42 points in from the outer edge."),
  "font.size-field-label": guessed(14.6, "The width of 'Store name (required)' in text-field-default.png and of 'Shipping address' in text-area-default.png fits 14.6 points in the system font.", NOBODY_MEASURED),
  "size.switch-thumb": measured(16, "switch-default.png", "32 pixels in the 2x image."),
  "size.switch-inset": measured(4, "switch-default.png", "The thumb sits 8 pixels inside the track in the 2x image."),
  "size.switch-border": measured(1, "switch-default.png", "Only the off track has a border."),
  "size.switch-label-gap": guessed(12, "No image shows a switch with a label.", NOBODY_MEASURED),
  "size.choice-row-pitch-in-section": measured(41, "section-default.png", "Rows in a section and in a scroll box are 82 pixels apart. A bare choice list's are 74."),
  "size.choice-card-padding-block": measured(16, "choicelist-default.png", "The first row's centre is 35 points below the card's top edge."),
  "size.choice-label-gap": measured(14, "choicelist-default.png", "From the right edge of the radio to the text, 29 pixels in the 2x image."),
  "size.choice-ring-width": measured(2, "choicelist-default.png", "About 3.6 pixels in the 2x image."),
  "size.choice-dot": measured(8, "choicelist-default.png", "16 pixels in the 2x image."),
  "size.stepper-value-width": guessed(64, "No image shows the stepper of a number field.", NOBODY_MEASURED),
  "size.picker-card-width": measured(358, "date-picker-default.png", "The date wheels and the time wheels use the same width."),
  "size.picker-card-padding-inline": measured(16, "date-picker-default.png", "The title starts 33 pixels in from the card's edge."),
  "size.picker-header-height": measured(58, "date-picker-default.png", "From the card's top edge to the weekday row."),
  "size.picker-title-chevron": measured(13, "date-picker-default.png", "The small blue chevron next to the month is 22 pixels tall in the 2x image. Our glyph fills 85 percent of its box."),
  "size.picker-arrow-icon": measured(22, "date-picker-default.png", "The previous and next arrows are 36 pixels tall in the 2x image. Our glyph fills 80 percent of its box."),
  "size.picker-arrow-width": measured(41, "date-picker-default.png", "The previous and next arrows are 82 pixels apart in the 2x image."),
  "size.picker-weekday-height": measured(16, "date-picker-default.png"),
  "size.picker-day-width": measured(50, "date-picker-default.png", "Day centres are 100 pixels apart in the 2x image."),
  "size.picker-day-height": measured(48, "date-picker-default.png", "Week rows are 96 pixels apart in the 2x image."),
  "size.picker-day-circle": measured(34, "date-picker-default.png", "The selected day's circle is 68 pixels wide in the 2x image."),
  "size.picker-actions-height": measured(28, "date-picker-default.png", "CANCEL and OK sit in a row whose centre is 328 points below the card's top edge."),
  "size.picker-actions-gap": measured(24, "date-picker-default.png", "From CANCEL to OK, 50 pixels in the 2x image."),
  "size.picker-bottom-padding": measured(19, "date-picker-default.png"),
  "size.wheel-top-padding": measured(23, "date-spinner-default.png"),
  "size.wheel-height": measured(178, "date-spinner-default.png", "From the faint first row to the faint last row."),
  "size.wheel-band-height": measured(34, "date-spinner-default.png", "68 pixels in the 2x image."),
  "size.wheel-actions-gap": measured(9, "date-spinner-default.png"),
  "size.wheel-bottom-padding": measured(8, "date-spinner-default.png"),
  "size.wheel-radius": measured(95, "date-spinner-default.png", "Fitted to how far each row sits from the highlighted one. The wheel is a cylinder, so rows bunch up toward the ends."),
  "size.wheel-month-width": measured(130, "date-spinner-default.png", "Set so that the three column centres match the image."),
  "size.wheel-day-width": measured(64, "date-spinner-default.png"),
  "size.wheel-year-width": measured(90, "date-spinner-default.png"),
  "size.wheel-hour-width": measured(66, "time-spinner-default.png", "Hours are right aligned."),
  "size.wheel-minute-width": measured(56, "time-spinner-default.png"),
  "size.wheel-meridiem-width": measured(60, "time-spinner-default.png", "AM and PM are left aligned."),
  "size.wheel-hour-gap": measured(30, "time-spinner-default.png", "From the hour column to the minute column."),
  "size.wheel-date-shift": measured(11, "date-spinner-default.png", "The three columns sit 5.5 points right of centre, so the row has 11 points more space on its left."),
  "size.wheel-time-shift": measured(28, "time-spinner-default.png", "The three columns sit 14 points left of centre, so the row has 28 points more space on its right."),
  "size.wheel-meridiem-gap": measured(17, "time-spinner-default.png", "From the minute column to the AM and PM column."),
  "wheel.step": measured("19.3deg", "date-spinner-default.png", "Fitted to the rows' spacing, like the radius."),
  "font.size-picker-title": guessed(21, "The width of 'October 2025' in date-picker-default.png fits 21 points in the system font.", NOBODY_MEASURED),
  "font.size-picker-weekday": guessed(13, "The width of 'SUN' in date-picker-default.png fits 13 points in the system font.", NOBODY_MEASURED),
  "font.size-picker-day": guessed(20, "The digits in date-picker-default.png are 14 points tall.", NOBODY_MEASURED),
  "font.size-picker-action": guessed(15, "The width of 'CANCEL' in date-picker-default.png fits 15 points in the system font.", NOBODY_MEASURED),
  "font.size-wheel": guessed(24, "The width of 'September' in date-spinner-default.png fits 24 points in the system font.", NOBODY_MEASURED),

  // Grids, frames and devices.
  "grid.tile-columns-ipad": guessed("2", "smart-grid.png shows two columns beside the cart.", NOBODY_MEASURED),
  "grid.tile-columns-iphone": guessed("2", NOBODY_MEASURED),
  "modal.ipad-width": guessed(705, "The card in cart-lineitem-action.png and customer-details-block.png is 705 points wide when the screen is 1080 wide.", "Read at the scale of device.ipad-width."),
  "modal.ipad-height": guessed(748, "The card in cart-lineitem-action.png. The one in customer-details-block.png is 731 tall.", "Read at the scale of device.ipad-width."),

  // The preview host chrome, which stands in for the native POS screens around an extension. Read from the iPad screens in
  // smart-grid.png, customer-details-block.png, cart-lineitem-action.png and post-purchase-action.png, at the scale that
  // makes the screen 1080 points wide (see device.ipad-width). The iPhone has no screen in any image, so its values are guesses.
  "size.host-status-bar": measured(24, "post-purchase-action.png", "The header's divider sits 72 points below the screen's top edge and the header is 48 tall."),
  "size.host-status-bar-iphone": guessed(54, "No iPhone screen is pictured. An iPhone with a notch has about this much room above its content.", NOBODY_MEASURED),
  "size.host-bottom-inset": measured(30, "smart-grid.png", "The checkout bar and the last rail button end 30 points above the screen's bottom edge."),
  "size.host-content-padding": measured(16, "post-purchase-action.png", "Content sits 16.6 points in from the screen's edge and 16 from a card's edge."),
  "size.host-column-gap": measured(24, "customer-details-block.png", "From the content column to the action column, 24.4 points."),
  "size.host-header-height": measured(48, "cart-lineitem-action.png", "From a card's top edge to the divider under its close row, 48.7 points."),
  "size.host-rail-width": measured(80, "smart-grid.png", "The tile grid starts 80 points in from the screen's left edge."),
  "size.host-rail-pitch": measured(62, "smart-grid.png", "The distance between two rail icons' centres."),
  "size.host-rail-icon": measured(18, "smart-grid.png", "The home icon is 18 points wide."),
  "size.host-rail-indicator-width": measured(8, "smart-grid.png", "The blue mark on the active rail item."),
  "size.host-rail-indicator-height": measured(54, "smart-grid.png", "The blue mark on the active rail item."),
  "size.host-icon-box": measured(48, "smart-grid.png", "The square buttons at the bottom of the rail and the icon box of the add customer row."),
  "size.host-cart-width": measured(406, "smart-grid.png", "The cart column starts 674 points in from the left, which is 62.5 percent of the screen."),
  "size.host-tile-height": measured(115, "smart-grid.png", "A tile is 280 by 115 points, and five rows fit between the search field and the page dots."),
  "size.host-grid-gap": measured(16, "smart-grid.png", "Between tiles, 16 points each way."),
  "size.host-dot": measured(6, "smart-grid.png", "A page dot under the tile grid. The dots are 14 points apart."),
  "size.host-button-height": measured(47, "post-purchase-action.png", "The Done button and the Checkout bar."),
  "size.host-action-row-height": measured(45, "customer-details-block.png", "A native action row beside a detail screen's content."),
  "size.host-action-gap": measured(5, "cart-lineitem-action.png", "Between two native action rows. The extension's own row sits 16 points below them."),
  "size.host-bar-height": guessed(12, "The grey bars that stand in for native text.", NOBODY_MEASURED),
  "size.host-bar-width": guessed(160, "The grey bars that stand in for native text.", NOBODY_MEASURED),
  "size.host-tab-bar-height": guessed(56, "No iPhone screen is pictured. The home screen keeps its navigation in a row at the bottom.", NOBODY_MEASURED),
  "radius.host-control": measured(11, "smart-grid.png", "The search field, the checkout bar and the action rows are 10.5 to 11.7 points round."),
  "radius.host-tile": measured(12, "smart-grid.png", "Fitted to a tile's corner."),
  "radius.host-sheet": measured(12, "customer-details-block.png", "Fitted to the detail card's corner."),
  "font.size-host-title": guessed(20, "The glyphs of 'New order' in smart-grid.png are 14.7 points from the top of the N to the bottom of the d.", NOBODY_MEASURED),
  "font.size-host-subtitle": guessed(15, "The line under 'New order' in smart-grid.png is smaller than body text.", NOBODY_MEASURED),
  "device.frame-bezel": guessed(14, "The thickness of the dark border the gallery draws around the preview.", NOBODY_MEASURED),
  "device.frame-radius-ipad": guessed(36, "The corner radius of the gallery's iPad frame.", NOBODY_MEASURED),
  "device.frame-radius-iphone": guessed(52, "The corner radius of the gallery's iPhone frame.", NOBODY_MEASURED),
  "device.ipad-width": guessed(1080, "Derived: the iPad screens in Shopify's screenshots are 4 to 3, and their search field (48 points in search-field-default.png) and switch (40 wide in switch-default.png) match that scale when the screen is 1080 points wide, an iPad of 10.2 inches. Text cap height gives a 17 point body at the same scale. No Shopify source states it.", NOBODY_MEASURED),
  "device.ipad-height": guessed(810, "Derived from the 4 to 3 screen. See device.ipad-width.", NOBODY_MEASURED),
  "device.iphone-width": guessed(393, "An iPhone's logical size, from memory. No Shopify source gives one.", NOBODY_MEASURED),
  "device.iphone-height": guessed(852, "An iPhone's logical size, from memory. No Shopify source gives one.", NOBODY_MEASURED),
} as const satisfies Record<string, LookToken>;

export type PosLookTokenName = keyof typeof POS_LOOK_TOKENS;

export type ColorTokenName = Extract<PosLookTokenName, `color.${string}`>;

/** Tokens that change with the mode: every colour, and the toast, which is drawn as a light card on a dark screen. */
export type ModeTokenName = ColorTokenName | "toast.fill" | "toast.text";

export const LOOK_MODES = ["light", "dark"] as const;
export type LookMode = (typeof LOOK_MODES)[number];
/** The full POS screens in Shopify's screenshots are dark, so the preview starts dark. */
export const DEFAULT_LOOK_MODE: LookMode = "dark";

const BORROWED = "Shopify shows no such thing in dark mode. It is the neighbouring dark value, as the light one is the neighbouring light value.";
const DARK_NOTE = "A thin glyph's core reads brighter than its average, so text colours are the brightest pixels of the strokes.";

/**
 * What each colour looks like in dark mode, read from the iPad screens. Anything the screens do not picture
 * is a guess that keeps the light token's job: a dark hue of the same family, or the nearest measured dark value.
 */
export const DARK_LOOK_TOKENS = {
  "color.text": measured("#ffffff", "customer-details-block.png"),
  "color.text-strong": measured("#ffffff", "customer-details-block.png"),
  "color.text-secondary": measured("#c1c5d1", "post-purchase-action.png", `Section titles such as 'Receipt options'. ${DARK_NOTE}`),
  "color.text-subdued": measured("#b3b7c5", "customer-details-block.png", `The grey second line of a row, such as 'Today at 1:22 PM'. ${DARK_NOTE}`),
  "color.text-hint": measured("#8f95a7", "smart-grid.png", `The label of a disabled tile. ${DARK_NOTE}`),
  "color.field-label": guessed("#b3b7c5", "No dark field is pictured. It borrows the subdued text colour.", NOBODY_MEASURED),
  "color.text-area-label": guessed("#b3b7c5", "No dark field is pictured. It borrows the subdued text colour.", NOBODY_MEASURED),
  "color.field-placeholder": guessed("#8f95a7", "No dark field is pictured. It borrows the hint colour.", NOBODY_MEASURED),
  "color.field-details": guessed("#b3b7c5", "No dark field is pictured. It borrows the subdued text colour.", NOBODY_MEASURED),
  "color.action": measured("#004dff", "customer-details-block.png", "The switch's track when on. The Done button in post-purchase-action.png is the same blue."),
  "color.link": measured("#008fff", "customer-details-block.png", "'View all orders' and 'Create unverified return'."),
  "color.surface": measured("#191b1f", "customer-details-block.png", "The detail card. Tiles and the full-screen action screens use the same fill."),
  "color.border": measured("#2b2e34", "post-purchase-action.png", "The divider under the header."),
  "color.secondary-fill": measured("#292c32", "customer-details-block.png", "The 'Add to cart' row."),
  "color.field-fill": guessed("#202227", "No dark field is pictured. It borrows the fill of the quantity stepper in cart-lineitem-action.png.", NOBODY_MEASURED),
  "color.search-border": measured("#191b1f", "smart-grid.png", "The search field has no visible edge. Its border is its own fill."),
  "color.neutral-fill": measured("#292c32", "customer-details-block.png", "The 'Paid' pill."),
  "color.neutral-text": measured("#d9dce3", "customer-details-block.png", `The 'Paid' pill. ${DARK_NOTE}`),
  "color.info-fill": measured("#002477", "customer-details-block.png", "The 'Ready for pickup' pill."),
  "color.info-text": measured("#a9eaff", "customer-details-block.png", `The 'Ready for pickup' pill. ${DARK_NOTE}`),
  "color.success-fill": guessed("#0f3a14", "No dark success fill is pictured. A dark green, as the info fill is a dark blue.", NOBODY_MEASURED),
  "color.success-text": measured("#9df995", "post-purchase-action.png", `The check mark beside a payment. ${DARK_NOTE}`),
  "color.warning-fill": guessed("#3d2a00", "No dark warning is pictured. A dark amber, as the info fill is a dark blue.", NOBODY_MEASURED),
  "color.warning-text": guessed("#ffc94d", "No dark warning is pictured. A light amber, as the info text is a light blue.", NOBODY_MEASURED),
  "color.caution-fill": guessed("#3d2a00", "The caution tone borrows the warning tone.", NOBODY_MEASURED),
  "color.caution-text": guessed("#ffc94d", "The caution tone borrows the warning tone.", NOBODY_MEASURED),
  "color.critical-fill": guessed("#4a110c", "No dark critical fill is pictured. A dark red, as the info fill is a dark blue.", NOBODY_MEASURED),
  "color.critical-text": measured("#fb4d3d", "cart-lineitem-action.png", `'Remove from cart'. ${DARK_NOTE}`),
  "color.accent-fill": guessed("#002477", "The accent tone borrows the info fill.", NOBODY_MEASURED),
  "color.accent-border": guessed("#004dff", "The accent tone borrows the action colour.", NOBODY_MEASURED),
  "color.accent-text": guessed("#a9eaff", "The accent tone borrows the info text.", NOBODY_MEASURED),
  "color.pressed-fill": guessed("#202227", BORROWED, NOBODY_MEASURED),
  "color.touch-circle": guessed("#1f3a6b", BORROWED, NOBODY_MEASURED),
  "color.skeleton": guessed("#2b2e34", "The grey bars of the host chrome. They borrow the divider colour.", NOBODY_MEASURED),
  "color.spinner-track": guessed("#2b2e34", BORROWED, NOBODY_MEASURED),
  "color.spinner-segment": guessed("#fcfcfd", BORROWED, NOBODY_MEASURED),
  "color.shadow": guessed("rgba(0, 0, 0, 0)", "The dark cards in the screenshots cast no visible shadow.", NOBODY_MEASURED),
  "color.scrim": measured("rgba(0, 0, 0, 0.6)", "cart-lineitem-action.png", "The cart panel's #101114 turns into #060708 behind the card, which is black at 60 percent."),
  "color.modal-bar-neutral": guessed("#8f95a7", "It borrows the dark hint colour.", NOBODY_MEASURED),
  "color.button-critical": guessed("#fb4d3d", "It borrows the dark critical text colour.", NOBODY_MEASURED),
  "color.button-warning": guessed("#ffc94d", "It borrows the dark warning text colour.", NOBODY_MEASURED),
  "color.button-caution": guessed("#ffc94d", "It borrows the dark warning text colour.", NOBODY_MEASURED),
  "color.field-error-border": guessed("#fb4d3d", "It borrows the dark critical text colour.", NOBODY_MEASURED),
  "color.field-focus-border": guessed("#008fff", "It borrows the dark link colour.", NOBODY_MEASURED),
  "color.switch-off-fill": guessed("#4a4e5a", "No dark switch that is off is pictured. A grey between the dark surface and the thumb.", NOBODY_MEASURED),
  "color.switch-off-border": guessed("#4a4e5a", "No dark switch that is off is pictured.", NOBODY_MEASURED),
  "color.host-page": measured("#050506", "smart-grid.png", "The page behind the tiles and the rail."),
  "color.host-panel": measured("#101114", "smart-grid.png", "The cart column."),
  "color.host-control": measured("#202227", "smart-grid.png", "The checkout bar."),
  "color.host-dot-inactive": measured("#353842", "smart-grid.png", "The page dots that are not the current page."),
  "toast.fill": guessed("#fcfcfd", "Shopify shows no toast. On a dark screen it is drawn as a light card.", NOBODY_MEASURED),
  "toast.text": guessed("#050506", "Shopify shows no toast. On a dark screen it is drawn as a light card.", NOBODY_MEASURED),
} as const satisfies Partial<Record<ModeTokenName, LookToken>>;

/** Colours that read the same in both modes: a label on the action blue, the QR code's paper, the switch thumb, the bezel. */
export const MODE_INDEPENDENT_COLORS: readonly ColorTokenName[] = ["color.on-action", "color.action-border", "color.qr-light", "color.switch-thumb", "color.device-frame"];

export function resolveLookTokens(mode: LookMode = "light", tokens: Readonly<Record<string, LookToken>> = POS_LOOK_TOKENS): Record<string, LookToken> {
  if (mode === "light") return { ...tokens };
  const overrides: Readonly<Record<string, LookToken>> = DARK_LOOK_TOKENS;
  return Object.fromEntries(Object.entries(tokens).map(([name, token]) => [name, overrides[name] ?? token]));
}

export function parseLookMode(value: string | undefined): LookMode {
  return LOOK_MODES.find((mode) => mode === value) ?? DEFAULT_LOOK_MODE;
}

export interface NamedLookToken {
  readonly name: string;
  readonly token: LookToken;
}

const CSS_VARIABLE_PREFIX = "--pos-";

export function toCssVariableName(tokenName: string): string {
  return `${CSS_VARIABLE_PREFIX}${tokenName.replace(/\./g, "-")}`;
}

export function toCssValue(value: LookTokenValue): string {
  return typeof value === "number" ? `${value}px` : value;
}

export function toCssVariables(tokens: Readonly<Record<string, LookToken>> = POS_LOOK_TOKENS, mode: LookMode = "light"): Record<string, string> {
  return Object.fromEntries(Object.entries(resolveLookTokens(mode, tokens)).map(([name, token]) => [toCssVariableName(name), toCssValue(token.value)]));
}

export function listGuessedTokens(tokens: Readonly<Record<string, LookToken>> = POS_LOOK_TOKENS): NamedLookToken[] {
  return Object.entries(tokens)
    .filter(([, token]) => token.basis === "guessed")
    .map(([name, token]) => ({ name, token }));
}
