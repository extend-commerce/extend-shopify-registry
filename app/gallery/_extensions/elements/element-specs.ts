// Prop lists are the 2026-10 checkout types. Customer account matches them for these tags. The drift test is the check.
import { VALUE_FORMS, type ElementSpec, type KeywordPropSpec, type ValueForm } from "../../_pos/elements/element-spec";

function readForms(forms: readonly string[]): readonly ValueForm[] {
  return forms.map((form) => {
    const found = VALUE_FORMS.find((candidate) => candidate === form);
    if (!found) throw new Error(`Unknown value form ${form}`);
    return found;
  });
}

function keyword(
  values: readonly string[],
  options: { modifiers?: readonly string[]; maxParts?: number; allowsLength?: boolean; forms?: readonly string[] } = {},
): KeywordPropSpec {
  return {
    type: "keyword",
    values,
    ...(options.modifiers ? { modifiers: options.modifiers } : {}),
    ...(options.maxParts ? { maxParts: options.maxParts } : {}),
    ...(options.allowsLength ? { allowsLength: true } : {}),
    ...(options.forms ? { forms: readForms(options.forms) } : {}),
  };
}

export const ABBREVIATION_SPEC: ElementSpec = {
  tag: "s-abbreviation",
  props: {
    id: { type: "string" },
    title: { type: "string" },
  },
  events: [],
  slots: [],
};

export const BADGE_SPEC: ElementSpec = {
  tag: "s-badge",
  props: {
    color: keyword(["base","subdued"]),
    icon: keyword(["alert-circle","alert-triangle","alert-triangle-filled","arrow-down","arrow-left","arrow-right","arrow-up","arrow-up-right","bag","bullet","calendar","camera","caret-down","cart","cash-dollar","categories","check","check-circle","check-circle-filled","chevron-down","chevron-left","chevron-right","chevron-up","circle","clipboard","clock","credit-card","delete","delivered","delivery","disabled","discount","edit","email","empty","external","filter","geolocation","gift-card","globe","grid","image","info","info-filled","list-bulleted","location","lock","map","menu","menu-horizontal","menu-vertical","minus","mobile","note","order","organization","plus","profile","question-circle","question-circle-filled","reorder","reset","return","savings","search","settings","star","star-filled","star-half","store","truck","upload","x","x-circle","x-circle-filled"]),
    iconPosition: keyword(["end","start"]),
    id: { type: "string" },
    size: keyword(["base","small","small-100"]),
    tone: keyword(["auto","critical","neutral"]),
  },
  events: [],
  slots: [],
};

export const BANNER_SPEC: ElementSpec = {
  tag: "s-banner",
  props: {
    collapsible: { type: "boolean" },
    dismissible: { type: "boolean" },
    heading: { type: "string" },
    hidden: { type: "boolean" },
    id: { type: "string" },
    tone: keyword(["auto","critical","info","success","warning"]),
  },
  events: ["afterhide","dismiss"],
  slots: [],
};

export const BOX_SPEC: ElementSpec = {
  tag: "s-box",
  props: {
    accessibilityLabel: { type: "string" },
    accessibilityRole: keyword(["alert","aside","footer","generic","header","list-item","list-item-separator","main","navigation","none","ordered-list","presentation","section","separator","status","unordered-list"]),
    accessibilityVisibility: keyword(["exclusive","hidden","visible"]),
    background: keyword(["base","subdued","transparent"]),
    blockSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    border: keyword(["base","large","large-100","large-200","none"], { modifiers: ["auto","dashed","dotted","solid"], maxParts: 3 }),
    borderRadius: keyword(["base","large","large-100","max","none","small","small-100"], { maxParts: 4 }),
    borderStyle: keyword(["auto","dashed","dotted","none","solid"], { maxParts: 4 }),
    borderWidth: keyword(["base","large","large-100","large-200","none"], { maxParts: 4 }),
    display: keyword(["auto","none"], { forms: ["container"] }),
    id: { type: "string" },
    inlineSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    insetBlock: keyword(["auto"], { forms: ["inset"] }),
    insetInline: keyword(["auto"], { forms: ["inset"] }),
    maxBlockSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    maxInlineSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    minBlockSize: keyword([], { allowsLength: true, forms: ["container"] }),
    minInlineSize: keyword([], { allowsLength: true, forms: ["container"] }),
    overflow: keyword(["hidden","visible"]),
    padding: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 4, forms: ["container"] }),
    paddingBlock: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    paddingBlockEnd: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingBlockStart: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingInline: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    paddingInlineEnd: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingInlineStart: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    position: keyword(["absolute","relative"]),
    transform: keyword(["none"], { forms: ["translate"] }),
  },
  events: [],
  slots: [],
};

export const BUTTON_SPEC: ElementSpec = {
  tag: "s-button",
  props: {
    accessibilityLabel: { type: "string" },
    command: keyword(["--auto","--copy","--hide","--show","--toggle"]),
    commandFor: { type: "string" },
    disabled: { type: "boolean" },
    href: { type: "string" },
    id: { type: "string" },
    inlineSize: keyword(["auto","fill","fit-content"]),
    interestFor: { type: "string" },
    loading: { type: "boolean" },
    target: keyword(["_blank","auto"]),
    tone: keyword(["auto","critical","neutral"]),
    type: keyword(["button","submit"]),
    variant: keyword(["auto","primary","secondary"]),
  },
  events: ["click"],
  slots: [],
};

export const CLICKABLE_SPEC: ElementSpec = {
  tag: "s-clickable",
  props: {
    accessibilityLabel: { type: "string" },
    accessibilityVisibility: keyword(["exclusive","hidden","visible"]),
    background: keyword(["base","subdued","transparent"]),
    blockSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    border: keyword(["base","large","large-100","large-200","none"], { modifiers: ["auto","dashed","dotted","solid"], maxParts: 3 }),
    borderRadius: keyword(["base","large","large-100","max","none","small","small-100"], { maxParts: 4 }),
    borderStyle: keyword(["auto","dashed","dotted","none","solid"], { maxParts: 4 }),
    borderWidth: keyword(["base","large","large-100","large-200","none"], { maxParts: 4 }),
    command: keyword(["--auto","--copy","--hide","--show","--toggle"]),
    commandFor: { type: "string" },
    disabled: { type: "boolean" },
    display: keyword(["auto","none"], { forms: ["container"] }),
    href: { type: "string" },
    id: { type: "string" },
    inlineSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    interestFor: { type: "string" },
    lang: { type: "string" },
    loading: { type: "boolean" },
    maxBlockSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    maxInlineSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    minBlockSize: keyword([], { allowsLength: true, forms: ["container"] }),
    minInlineSize: keyword([], { allowsLength: true, forms: ["container"] }),
    overflow: keyword(["hidden","visible"]),
    padding: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 4, forms: ["container"] }),
    paddingBlock: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    paddingBlockEnd: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingBlockStart: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingInline: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    paddingInlineEnd: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingInlineStart: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    target: keyword(["_blank","auto"]),
    type: keyword(["button","submit"]),
  },
  events: ["blur","click","focus"],
  slots: [],
};

export const DIVIDER_SPEC: ElementSpec = {
  tag: "s-divider",
  props: {
    direction: keyword(["block","inline"]),
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const GRID_SPEC: ElementSpec = {
  tag: "s-grid",
  props: {
    accessibilityLabel: { type: "string" },
    accessibilityRole: keyword(["alert","aside","footer","generic","header","list-item","list-item-separator","main","navigation","none","ordered-list","presentation","section","separator","status","unordered-list"]),
    accessibilityVisibility: keyword(["exclusive","hidden","visible"]),
    alignContent: keyword(["center","end","normal","space-around","space-between","space-evenly","start","stretch"], { forms: ["container"] }),
    alignItems: keyword(["baseline","center","end","normal","start","stretch"], { forms: ["container"] }),
    background: keyword(["base","subdued","transparent"]),
    blockSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    border: keyword(["base","large","large-100","large-200","none"], { modifiers: ["auto","dashed","dotted","solid"], maxParts: 3 }),
    borderColor: keyword(["base"]),
    borderRadius: keyword(["base","large","large-100","max","none","small","small-100"], { maxParts: 4 }),
    borderStyle: keyword(["auto","dashed","dotted","none","solid"], { maxParts: 4 }),
    borderWidth: keyword(["base","large","large-100","large-200","none"], { maxParts: 4 }),
    columnGap: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    display: keyword(["auto","none"], { forms: ["container"] }),
    gap: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    gridTemplateColumns: { type: "string" },
    gridTemplateRows: { type: "string" },
    id: { type: "string" },
    inlineSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    justifyContent: keyword(["center","end","normal","space-around","space-between","space-evenly","start","stretch"], { forms: ["container"] }),
    justifyItems: keyword(["baseline","center","end","normal","start","stretch"], { forms: ["container"] }),
    maxBlockSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    maxInlineSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    minBlockSize: keyword([], { allowsLength: true, forms: ["container"] }),
    minInlineSize: keyword([], { allowsLength: true, forms: ["container"] }),
    overflow: keyword(["hidden","visible"]),
    padding: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 4, forms: ["container"] }),
    paddingBlock: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    paddingBlockEnd: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingBlockStart: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingInline: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    paddingInlineEnd: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingInlineStart: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    placeContent: keyword(["center","end","normal","space-around","space-between","space-evenly","start","stretch"], { maxParts: 2, forms: ["container"] }),
    placeItems: keyword(["baseline","center","end","normal","start","stretch"], { maxParts: 2, forms: ["container"] }),
    rowGap: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
  },
  events: [],
  slots: [],
};

export const GRID_ITEM_SPEC: ElementSpec = {
  tag: "s-grid-item",
  props: {
    accessibilityLabel: { type: "string" },
    accessibilityRole: keyword(["alert","aside","footer","generic","header","list-item","list-item-separator","main","navigation","none","ordered-list","presentation","section","separator","status","unordered-list"]),
    accessibilityVisibility: keyword(["exclusive","hidden","visible"]),
    background: keyword(["base","subdued","transparent"]),
    blockSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    border: keyword(["base","large","large-100","large-200","none"], { modifiers: ["auto","dashed","dotted","solid"], maxParts: 3 }),
    borderColor: keyword(["base"]),
    borderRadius: keyword(["base","large","large-100","max","none","small","small-100"], { maxParts: 4 }),
    borderStyle: keyword(["auto","dashed","dotted","none","solid"], { maxParts: 4 }),
    borderWidth: keyword(["base","large","large-100","large-200","none"], { maxParts: 4 }),
    display: keyword(["auto","none"], { forms: ["container"] }),
    gridColumn: keyword(["auto"], { forms: ["span"] }),
    gridRow: keyword(["auto"], { forms: ["span"] }),
    id: { type: "string" },
    inlineSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    maxBlockSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    maxInlineSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    minBlockSize: keyword([], { allowsLength: true, forms: ["container"] }),
    minInlineSize: keyword([], { allowsLength: true, forms: ["container"] }),
    overflow: keyword(["hidden","visible"]),
    padding: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 4, forms: ["container"] }),
    paddingBlock: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    paddingBlockEnd: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingBlockStart: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingInline: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    paddingInlineEnd: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingInlineStart: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
  },
  events: [],
  slots: [],
};

export const HEADING_SPEC: ElementSpec = {
  tag: "s-heading",
  props: {
    accessibilityRole: keyword(["heading","none","presentation"]),
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const LINK_SPEC: ElementSpec = {
  tag: "s-link",
  props: {
    accessibilityLabel: { type: "string" },
    command: keyword(["--auto","--copy","--hide","--show","--toggle"]),
    commandFor: { type: "string" },
    href: { type: "string" },
    id: { type: "string" },
    interestFor: { type: "string" },
    lang: { type: "string" },
    target: keyword(["_blank","auto"]),
    tone: keyword(["auto","neutral"]),
  },
  events: ["click"],
  slots: [],
};

export const LIST_ITEM_SPEC: ElementSpec = {
  tag: "s-list-item",
  props: {
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const ORDERED_LIST_SPEC: ElementSpec = {
  tag: "s-ordered-list",
  props: {
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const PARAGRAPH_SPEC: ElementSpec = {
  tag: "s-paragraph",
  props: {
    accessibilityVisibility: keyword(["exclusive","hidden","visible"]),
    color: keyword(["base","subdued"]),
    dir: keyword(["auto","ltr","rtl"]),
    id: { type: "string" },
    lang: { type: "string" },
    textAlign: keyword(["auto","center","end","start"]),
    tone: keyword(["auto","critical","custom","info","neutral","success","warning"]),
    type: keyword(["paragraph","small"]),
  },
  events: [],
  slots: [],
};

export const PRESS_BUTTON_SPEC: ElementSpec = {
  tag: "s-press-button",
  props: {
    accessibilityLabel: { type: "string" },
    defaultPressed: { type: "boolean" },
    disabled: { type: "boolean" },
    id: { type: "string" },
    inlineSize: keyword(["auto","fill","fit-content"]),
    lang: { type: "string" },
    loading: { type: "boolean" },
    pressed: { type: "boolean" },
  },
  events: ["blur","click","focus"],
  slots: [],
};

export const PROGRESS_SPEC: ElementSpec = {
  tag: "s-progress",
  props: {
    accessibilityLabel: { type: "string" },
    id: { type: "string" },
    max: { type: "number" },
    tone: keyword(["auto","critical"]),
    value: { type: "number" },
  },
  events: [],
  slots: [],
};

export const QUERY_CONTAINER_SPEC: ElementSpec = {
  tag: "s-query-container",
  props: {
    containerName: { type: "string" },
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const SCROLL_BOX_SPEC: ElementSpec = {
  tag: "s-scroll-box",
  props: {
    accessibilityLabel: { type: "string" },
    accessibilityRole: keyword(["alert","aside","footer","generic","header","list-item","list-item-separator","main","navigation","none","ordered-list","presentation","section","separator","status","unordered-list"]),
    accessibilityVisibility: keyword(["exclusive","hidden","visible"]),
    background: keyword(["base","subdued","transparent"]),
    blockSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    border: keyword(["base","large","large-100","large-200","none"], { modifiers: ["auto","dashed","dotted","solid"], maxParts: 3 }),
    borderColor: keyword(["base"]),
    borderRadius: keyword(["base","large","large-100","max","none","small","small-100"], { maxParts: 4 }),
    borderStyle: keyword(["auto","dashed","dotted","none","solid"], { maxParts: 4 }),
    borderWidth: keyword(["base","large","large-100","large-200","none"], { maxParts: 4 }),
    display: keyword(["auto","none"], { forms: ["container"] }),
    id: { type: "string" },
    inlineSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    maxBlockSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    maxInlineSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    minBlockSize: keyword([], { allowsLength: true, forms: ["container"] }),
    minInlineSize: keyword([], { allowsLength: true, forms: ["container"] }),
    overflow: keyword(["auto","hidden"], { maxParts: 2 }),
    padding: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 4, forms: ["container"] }),
    paddingBlock: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    paddingBlockEnd: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingBlockStart: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingInline: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    paddingInlineEnd: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingInlineStart: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
  },
  events: [],
  slots: [],
};

export const SECTION_SPEC: ElementSpec = {
  tag: "s-section",
  props: {
    accessibilityLabel: { type: "string" },
    heading: { type: "string" },
    id: { type: "string" },
    padding: keyword(["base","none"]),
  },
  events: [],
  slots: [],
};

export const SKELETON_PARAGRAPH_SPEC: ElementSpec = {
  tag: "s-skeleton-paragraph",
  props: {
    content: { type: "string" },
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const SPINNER_SPEC: ElementSpec = {
  tag: "s-spinner",
  props: {
    accessibilityLabel: { type: "string" },
    id: { type: "string" },
    size: keyword(["base","large","large-100","small","small-100"]),
  },
  events: [],
  slots: [],
};

export const STACK_SPEC: ElementSpec = {
  tag: "s-stack",
  props: {
    accessibilityLabel: { type: "string" },
    accessibilityRole: keyword(["alert","aside","footer","generic","header","list-item","list-item-separator","main","navigation","none","ordered-list","section","separator","status","unordered-list"]),
    alignContent: keyword(["center","end","normal","space-around","space-between","space-evenly","start","stretch"], { forms: ["container"] }),
    alignItems: keyword(["center","end","normal","start","stretch"], { forms: ["container"] }),
    background: keyword(["base","subdued","transparent"]),
    blockSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    border: keyword(["base","large","large-100","large-200","none"], { modifiers: ["auto","dashed","dotted","solid"], maxParts: 3 }),
    borderRadius: keyword(["base","large","large-100","max","none","small","small-100"], { maxParts: 4 }),
    borderStyle: keyword(["auto","dashed","dotted","none","solid"], { maxParts: 4 }),
    borderWidth: keyword(["base","large","large-100","large-200","none"], { maxParts: 4 }),
    columnGap: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    direction: keyword(["block","inline"], { forms: ["container"] }),
    display: keyword(["auto","none"], { forms: ["container"] }),
    gap: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    id: { type: "string" },
    inlineSize: keyword(["auto"], { allowsLength: true, forms: ["container"] }),
    justifyContent: keyword(["center","end","normal","space-around","space-between","space-evenly","start","stretch"], { forms: ["container"] }),
    maxBlockSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    maxInlineSize: keyword(["none"], { allowsLength: true, forms: ["container"] }),
    minBlockSize: keyword([], { allowsLength: true, forms: ["container"] }),
    minInlineSize: keyword([], { allowsLength: true, forms: ["container"] }),
    overflow: keyword(["hidden","visible"]),
    padding: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 4, forms: ["container"] }),
    paddingBlock: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    paddingBlockEnd: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingBlockStart: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingInline: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { maxParts: 2, forms: ["container"] }),
    paddingInlineEnd: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    paddingInlineStart: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
    rowGap: keyword(["base","large","large-100","large-200","large-300","large-400","large-500","none","small","small-100","small-200","small-300","small-400","small-500"], { forms: ["container"] }),
  },
  events: [],
  slots: [],
};

export const TEXT_SPEC: ElementSpec = {
  tag: "s-text",
  props: {
    accessibilityVisibility: keyword(["exclusive","hidden","visible"]),
    color: keyword(["base","subdued"]),
    dir: keyword(["auto","ltr","rtl"]),
    display: keyword(["auto","none"], { forms: ["container"] }),
    id: { type: "string" },
    lang: { type: "string" },
    tone: keyword(["auto","critical","custom","info","neutral","success","warning"]),
    type: keyword(["address","emphasis","generic","mark","offset","redundant","small","strong"]),
  },
  events: [],
  slots: [],
};

export const TIME_SPEC: ElementSpec = {
  tag: "s-time",
  props: {
    dateTime: { type: "string" },
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const UNORDERED_LIST_SPEC: ElementSpec = {
  tag: "s-unordered-list",
  props: {
    id: { type: "string" },
  },
  events: [],
  slots: [],
};

export const PAGE_SPEC: ElementSpec = {
  tag: "s-page",
  props: {
    heading: { type: "string" },
    inlineSize: keyword(["base","large"]),
    subheading: { type: "string" },
  },
  events: [],
  slots: ["breadcrumb-actions","primary-action","secondary-actions"],
};

export const CUSTOMER_ACCOUNT_ACTION_SPEC: ElementSpec = {
  tag: "s-customer-account-action",
  props: {
    heading: { type: "string" },
  },
  events: [],
  slots: ["primary-action","secondary-actions"],
};
