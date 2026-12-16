export type PreviewChoice = { key: string; label: string };

export type PreviewOption = { key: string; label: string; choices: PreviewChoice[] };

export type PreviewDefinition = {
  /** What the preview frame's nav calls the page. */
  navLabel: string;
  states: PreviewChoice[];
  /** The frame's nav item that stands for this template. Defaults to the list page's. */
  currentNavItem?: string;
  /** A line under the frame for a state that needs a word of explanation, by state key. */
  stateHints?: Record<string, string>;
  /** Extra switches beside the states, such as an optional part. The first choice is the default. */
  options: PreviewOption[];
};

export type PreviewSelection = { state: string; options: Record<string, string> };

export type SearchParamValues = Record<string, string | string[] | undefined>;

export const PREVIEW_WIDTHS: PreviewChoice[] = [
  { key: "desktop", label: "Desktop" },
  { key: "mobile", label: "Mobile" },
];

// Register a template's states here, and its renderer in preview-renderers.tsx.
export const PREVIEW_DEFINITIONS: Record<string, PreviewDefinition> = {
  "list-page": {
    navLabel: "Price lists",
    states: [
      { key: "data", label: "Data" },
      { key: "loading", label: "Loading" },
      { key: "empty", label: "Empty" },
      { key: "no-matches", label: "No matches" },
      { key: "worst-case", label: "Worst case" },
    ],
    options: [
      {
        key: "views",
        label: "Saved views",
        choices: [
          { key: "off", label: "Off" },
          { key: "on", label: "On" },
        ],
      },
    ],
  },
  "detail-page": {
    navLabel: "Price lists",
    states: [
      { key: "data", label: "Data" },
      { key: "loading", label: "Loading" },
      { key: "load-error", label: "Load error" },
      { key: "no-customers", label: "No customers" },
      { key: "save-error", label: "Save error" },
      { key: "worst-case", label: "Worst case" },
    ],
    options: [],
    stateHints: {
      "load-error": "Press Retry. The preview loads the price list after a short wait.",
      "save-error": "Change a field and press Save in the save bar. The preview makes every save fail.",
    },
  },
  "settings-page": {
    navLabel: "Price lists",
    states: [
      { key: "data", label: "Data" },
      { key: "loading", label: "Loading" },
      { key: "load-error", label: "Load error" },
      { key: "save-error", label: "Save error" },
      { key: "worst-case", label: "Worst case" },
    ],
    currentNavItem: "Settings",
    options: [],
    stateHints: {
      "load-error": "Press Retry. The preview loads the settings after a short wait.",
      "save-error": "Change a field and press Save in the save bar. The preview makes every save fail.",
    },
  },
  "empty-state": {
    navLabel: "Price lists",
    states: [
      { key: "nothing-yet", label: "Nothing yet" },
      { key: "setup-needed", label: "Setup needed" },
      { key: "no-matches", label: "No matches" },
      { key: "search-no-matches", label: "Search, no matches" },
      { key: "worst-case", label: "Worst case" },
    ],
    options: [],
    stateHints: {
      "no-matches": "The empty state sits in the table body, below the header row. It has no create action, only a way to change the filter.",
    },
  },
  onboarding: {
    navLabel: "Price lists",
    states: [
      { key: "fresh", label: "Fresh" },
      { key: "in-progress", label: "In progress" },
      { key: "all-done", label: "All done" },
      { key: "dismissed", label: "Dismissed" },
      { key: "loading", label: "Loading" },
      { key: "worst-case", label: "Worst case" },
    ],
    currentNavItem: "Home",
    options: [],
    stateHints: {
      fresh: "Tick a step to play it completing. In your app, a step completes when its work is done.",
      "all-done": "Press Remove guide to remove it. The rest of the home page stays.",
      dismissed: "Press Show setup guide to bring the guide back.",
    },
  },
  "home-page": {
    navLabel: "Price lists",
    states: [
      { key: "working", label: "Working" },
      { key: "loading", label: "Loading" },
      { key: "fresh", label: "Fresh install" },
      { key: "dismissed", label: "Everything dismissed" },
      { key: "metrics-failed", label: "Metrics failed" },
      { key: "partial", label: "One metric failed" },
      { key: "worst-case", label: "Worst case" },
    ],
    currentNavItem: "Home",
    options: [
      {
        key: "extensions",
        label: "Theme extensions",
        choices: [
          { key: "off", label: "Off" },
          { key: "on", label: "On" },
        ],
      },
    ],
    stateHints: {
      fresh: "A new install. The setup guide is open and there are no price lists yet.",
      dismissed: "The setup guide, the callout and the attention banner are dismissed. The metrics and recent price lists stay.",
      "metrics-failed": "The attention banner stays. Press Retry in the metrics section. The preview loads the metrics after a short wait.",
      partial: "Customers on a list failed. Press Retry on that metric. The other metrics stay.",
    },
  },
  "create-page": {
    navLabel: "Price lists",
    states: [
      { key: "untouched", label: "Untouched" },
      { key: "dirty", label: "Dirty" },
      { key: "invalid", label: "Invalid" },
      { key: "saving", label: "Saving" },
      { key: "save-failed", label: "Save failed" },
      { key: "unfinished", label: "Unfinished" },
      { key: "created", label: "Created" },
      { key: "nothing-picked", label: "Nothing picked" },
      { key: "many-products", label: "Many products" },
      { key: "worst-case", label: "Worst case" },
    ],
    options: [],
    stateHints: {
      dirty: "The form opens on typed values, so the save bar is already showing. Discard clears them.",
      invalid: "Press Save. Every error shows and focus moves to the name.",
      saving: "Press Save. The save takes a moment.",
      "save-failed": "Press Save. The preview makes every save fail.",
      unfinished: "Press Save. The preview never answers, so after 10 seconds the page says the save didn’t finish. Retry sends the same key.",
      created: "Press Save. The preview shows the toast and records the create.",
      "nothing-picked": "Press Add products to open the picker.",
    },
  },
  "import-page": {
    navLabel: "Price lists",
    states: [
      { key: "no-file", label: "No file" },
      { key: "wrong-type", label: "Wrong type" },
      { key: "too-large", label: "Too large" },
      { key: "ready", label: "Ready" },
      { key: "uploading", label: "Uploading" },
      { key: "running-unknown", label: "Running, unknown total" },
      { key: "running", label: "Running" },
      { key: "canceling", label: "Canceling" },
      { key: "canceled", label: "Canceled" },
      { key: "all-imported", label: "All imported" },
      { key: "some-failed", label: "Some rows failed" },
      { key: "all-failed", label: "All rows failed" },
      { key: "job-failed", label: "Job failed" },
      { key: "job-failed-nothing", label: "Job failed, nothing imported" },
      { key: "job-failed-unknown", label: "Job failed, count unknown" },
      { key: "progress-unavailable", label: "Progress unavailable" },
      { key: "worst-case", label: "Worst case" },
    ],
    options: [],
    stateHints: {
      ready: "Press Start import. The preview starts the upload. Leaving the page does not stop a running import.",
      running: "Press Cancel import. The preview shows the canceling moment, then what was imported before it stopped.",
      "job-failed": "Press Try again. The preview runs the same file again.",
      "some-failed": "Press Upload fixed file. The preview returns to choosing a file.",
      "progress-unavailable": "Press Check progress. The import did not fail. The preview shows the running job.",
    },
  },
  "report-page": {
    navLabel: "Price list report",
    states: [
      { key: "data", label: "Data" },
      { key: "loading", label: "Loading" },
      { key: "updating", label: "Updating" },
      { key: "empty", label: "Empty" },
      { key: "failed", label: "Couldn’t load" },
      { key: "breakdown-failed", label: "Breakdown failed" },
      { key: "worst-case", label: "Worst case" },
    ],
    options: [],
    stateHints: {
      updating: "The previous numbers stay, and the page says it is updating, until the new range loads.",
      empty: "The empty state names the period and offers the last 90 days.",
      failed: "Press Retry. The preview loads the report after a short wait.",
      "breakdown-failed": "The totals loaded. The breakdown did not. Press Retry to load it.",
    },
  },
};

function pickChoice(choices: PreviewChoice[], value: string | string[] | undefined): string {
  const requested = Array.isArray(value) ? value[0] : value;
  return choices.find((choice) => choice.key === requested)?.key ?? choices[0].key;
}

export function parseWidth(value: string | string[] | undefined): string {
  return pickChoice(PREVIEW_WIDTHS, value);
}

export function parseSelection(definition: PreviewDefinition, params: SearchParamValues): PreviewSelection {
  return {
    state: pickChoice(definition.states, params.state),
    options: Object.fromEntries(
      definition.options.map((option) => [option.key, pickChoice(option.choices, params[option.key])]),
    ),
  };
}

export function toSearchString(selection: PreviewSelection, extra: Record<string, string> = {}): string {
  const params = new URLSearchParams({ state: selection.state, ...selection.options, ...extra });
  return params.toString();
}
