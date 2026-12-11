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

  // Dark palette from the iPad screenshots. Recorded for a later dark toggle. Nothing reads it yet.
  "color.dark-page": measured("#050506", "smart-grid.png"),
  "color.dark-surface": measured("#191b1f", "smart-grid.png"),
  "color.dark-panel": measured("#101114", "smart-grid.png"),
  "color.dark-button-surface": measured("#202227", "smart-grid.png"),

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
  "size.page-aside-width": guessed(320, "Shopify's types name an aside slot on s-page. No image shows it.", NOBODY_MEASURED),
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
  "grid.tile-gap": guessed(8, NOBODY_MEASURED),
  "modal.ipad-width": guessed(720, NOBODY_MEASURED),
  "modal.ipad-height": guessed(640, NOBODY_MEASURED),
  "modal.iphone-height": guessed(780, NOBODY_MEASURED),
  // The preview host chrome, which stands in for the native POS screens around an extension. Nobody measured any of it.
  "size.host-rail-width": guessed(72, "The navigation rail of smart-grid.png is about 6 percent of the screen width.", NOBODY_MEASURED),
  "size.host-cart-width": guessed(440, "In smart-grid.png the cart column starts about 62 percent of the way across.", NOBODY_MEASURED),
  "size.host-tile-row-height": guessed(124, "A tile in smart-grid.png is about 2.45 times as wide as it is tall, and the grid is 629 points wide on an iPad.", NOBODY_MEASURED),
  "size.host-bar-height": guessed(12, "The grey bars that stand in for native text.", NOBODY_MEASURED),
  "size.host-bar-width": guessed(160, "The grey bars that stand in for native text.", NOBODY_MEASURED),
  "size.host-row-height": guessed(56, "A native action row on a detail screen.", NOBODY_MEASURED),
  "device.frame-bezel": guessed(14, "The thickness of the dark border the gallery draws around the preview.", NOBODY_MEASURED),
  "device.frame-radius-ipad": guessed(36, "The corner radius of the gallery's iPad frame.", NOBODY_MEASURED),
  "device.frame-radius-iphone": guessed(52, "The corner radius of the gallery's iPhone frame.", NOBODY_MEASURED),
  "device.ipad-width": guessed(1180, "An iPad's logical size, from memory. No Shopify source gives one.", NOBODY_MEASURED),
  "device.ipad-height": guessed(820, "An iPad's logical size, from memory. No Shopify source gives one.", NOBODY_MEASURED),
  "device.iphone-width": guessed(393, "An iPhone's logical size, from memory. No Shopify source gives one.", NOBODY_MEASURED),
  "device.iphone-height": guessed(852, "An iPhone's logical size, from memory. No Shopify source gives one.", NOBODY_MEASURED),
} as const satisfies Record<string, LookToken>;

export type PosLookTokenName = keyof typeof POS_LOOK_TOKENS;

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

export function toCssVariables(tokens: Readonly<Record<string, LookToken>> = POS_LOOK_TOKENS): Record<string, string> {
  return Object.fromEntries(Object.entries(tokens).map(([name, token]) => [toCssVariableName(name), toCssValue(token.value)]));
}

export function listGuessedTokens(tokens: Readonly<Record<string, LookToken>> = POS_LOOK_TOKENS): NamedLookToken[] {
  return Object.entries(tokens)
    .filter(([, token]) => token.basis === "guessed")
    .map(([name, token]) => ({ name, token }));
}
