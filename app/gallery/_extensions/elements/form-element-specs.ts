// Prop lists are the 2026-10 checkout types, and customer account matches them for these tags. The drift test is the check.
import type { ElementSpec } from "../../_pos/elements/element-spec";

const TEXT_AUTOCOMPLETE: readonly string[] = ["additional-name","address-level1","address-level2","address-level3","address-level4","address-line1","address-line2","address-line3","cc-additional-name","cc-family-name","cc-given-name","cc-name","cc-type","country","country-name","family-name","given-name","honorific-prefix","honorific-suffix","language","name","nickname","off","on","one-time-code","organization","organization-title","postal-code","sex","street-address","transaction-currency","username"];
const ADDRESS_GROUP_WORDS: readonly string[] = ["billing","shipping"];
const FIELD_ICONS: readonly string[] = ["alert-circle","alert-triangle","alert-triangle-filled","arrow-down","arrow-left","arrow-right","arrow-up","arrow-up-right","bag","bullet","calendar","camera","caret-down","cart","cash-dollar","categories","check","check-circle","check-circle-filled","chevron-down","chevron-left","chevron-right","chevron-up","circle","clipboard","clock","credit-card","delete","delivered","delivery","disabled","discount","edit","email","empty","external","filter","geolocation","gift-card","globe","grid","image","info","info-filled","list-bulleted","location","lock","map","menu","menu-horizontal","menu-vertical","minus","mobile","note","order","organization","plus","profile","question-circle","question-circle-filled","reorder","reset","return","savings","search","settings","star","star-filled","star-half","store","truck","upload","x","x-circle","x-circle-filled"];
const CONTACT_GROUP_WORDS: readonly string[] = ["billing","fax","home","mobile","pager","shipping"];
const PHONE_AUTOCOMPLETE: readonly string[] = ["off","on","tel","tel-area-code","tel-country-code","tel-extension","tel-local","tel-local-prefix","tel-local-suffix","tel-national"];
const DATE_AUTOCOMPLETE: readonly string[] = ["bday","bday-day","bday-month","bday-year","cc-expiry","cc-expiry-month","cc-expiry-year","off","on"];
const ANY_AUTOCOMPLETE: readonly string[] = ["additional-name","address-level1","address-level2","address-level3","address-level4","address-line1","address-line2","address-line3","bday","bday-day","bday-month","bday-year","cc-additional-name","cc-csc","cc-expiry","cc-expiry-month","cc-expiry-year","cc-family-name","cc-given-name","cc-name","cc-number","cc-type","country","country-name","current-password","email","family-name","given-name","honorific-prefix","honorific-suffix","impp","language","name","new-password","nickname","off","on","one-time-code","organization","organization-title","photo","postal-code","sex","street-address","tel","tel-area-code","tel-country-code","tel-extension","tel-local","tel-local-prefix","tel-local-suffix","tel-national","transaction-amount","transaction-currency","url","username"];

export const FORM_SPEC: ElementSpec = {
  tag: "s-form",
  props: {
    disabled: { type: "boolean" },
    id: { type: "string" },
  },
  events: ["submit"],
  slots: [],
};

export const TEXT_FIELD_SPEC: ElementSpec = {
  tag: "s-text-field",
  props: {
    autocomplete: { type: "keyword", values: TEXT_AUTOCOMPLETE, modifiers: ADDRESS_GROUP_WORDS, forms: ["section"], maxParts: 2 },
    defaultValue: { type: "string" },
    disabled: { type: "boolean" },
    error: { type: "string" },
    icon: { type: "keyword", values: FIELD_ICONS },
    id: { type: "string" },
    label: { type: "string" },
    labelAccessibilityVisibility: { type: "keyword", values: ["exclusive","visible"] },
    maxLength: { type: "number" },
    minLength: { type: "number" },
    name: { type: "string" },
    placeholder: { type: "string" },
    prefix: { type: "string" },
    readOnly: { type: "boolean" },
    required: { type: "boolean" },
    suffix: { type: "string" },
    value: { type: "string", default: "" },
  },
  events: ["blur","change","focus","input"],
  slots: ["accessory"],
};

export const EMAIL_FIELD_SPEC: ElementSpec = {
  tag: "s-email-field",
  props: {
    autocomplete: { type: "keyword", values: ["email","off","on"], modifiers: CONTACT_GROUP_WORDS, forms: ["section"], maxParts: 3 },
    defaultValue: { type: "string" },
    disabled: { type: "boolean" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    labelAccessibilityVisibility: { type: "keyword", values: ["exclusive","visible"] },
    maxLength: { type: "number" },
    minLength: { type: "number" },
    name: { type: "string" },
    placeholder: { type: "string" },
    readOnly: { type: "boolean" },
    required: { type: "boolean" },
    value: { type: "string", default: "" },
  },
  events: ["blur","change","focus","input"],
  slots: ["accessory"],
};

export const PASSWORD_FIELD_SPEC: ElementSpec = {
  tag: "s-password-field",
  props: {
    autocomplete: { type: "keyword", values: ["current-password","new-password","off","on"], modifiers: ADDRESS_GROUP_WORDS, forms: ["section"], maxParts: 2 },
    defaultValue: { type: "string" },
    disabled: { type: "boolean" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    labelAccessibilityVisibility: { type: "keyword", values: ["exclusive","visible"] },
    maxLength: { type: "number" },
    minLength: { type: "number" },
    name: { type: "string" },
    readOnly: { type: "boolean" },
    required: { type: "boolean" },
    value: { type: "string", default: "" },
  },
  events: ["blur","change","focus","input"],
  slots: ["accessory"],
};

export const URL_FIELD_SPEC: ElementSpec = {
  tag: "s-url-field",
  props: {
    autocomplete: { type: "keyword", values: ["impp","off","on","photo","url"], modifiers: CONTACT_GROUP_WORDS, forms: ["section"], maxParts: 3 },
    defaultValue: { type: "string" },
    disabled: { type: "boolean" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    labelAccessibilityVisibility: { type: "keyword", values: ["exclusive","visible"] },
    maxLength: { type: "number" },
    minLength: { type: "number" },
    name: { type: "string" },
    readOnly: { type: "boolean" },
    required: { type: "boolean" },
    value: { type: "string", default: "" },
  },
  events: ["blur","change","focus","input"],
  slots: ["accessory"],
};

export const NUMBER_FIELD_SPEC: ElementSpec = {
  tag: "s-number-field",
  props: {
    autocomplete: { type: "keyword", values: ["cc-csc","cc-number","off","on","one-time-code"], modifiers: ADDRESS_GROUP_WORDS, forms: ["section"], maxParts: 2 },
    controls: { type: "keyword", values: ["auto","none","stepper"], default: "auto" },
    defaultValue: { type: "string" },
    disabled: { type: "boolean" },
    error: { type: "string" },
    icon: { type: "keyword", values: FIELD_ICONS },
    id: { type: "string" },
    inputMode: { type: "keyword", values: ["decimal","numeric"] },
    label: { type: "string" },
    labelAccessibilityVisibility: { type: "keyword", values: ["exclusive","visible"] },
    max: { type: "number" },
    min: { type: "number" },
    name: { type: "string" },
    placeholder: { type: "string" },
    prefix: { type: "string" },
    readOnly: { type: "boolean" },
    required: { type: "boolean" },
    step: { type: "number" },
    suffix: { type: "string" },
    value: { type: "string", default: "" },
  },
  events: ["blur","change","focus","input"],
  slots: ["accessory"],
};

export const MONEY_FIELD_SPEC: ElementSpec = {
  tag: "s-money-field",
  props: {
    autocomplete: { type: "keyword", values: ["off","on","transaction-amount"], modifiers: ADDRESS_GROUP_WORDS, forms: ["section"], maxParts: 2 },
    defaultValue: { type: "string" },
    disabled: { type: "boolean" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    labelAccessibilityVisibility: { type: "keyword", values: ["exclusive","visible"] },
    max: { type: "number" },
    min: { type: "number" },
    name: { type: "string" },
    readOnly: { type: "boolean" },
    required: { type: "boolean" },
    step: { type: "number" },
    value: { type: "string", default: "" },
  },
  events: ["blur","change","focus","input"],
  slots: [],
};

export const PHONE_FIELD_SPEC: ElementSpec = {
  tag: "s-phone-field",
  props: {
    autocomplete: { type: "keyword", values: PHONE_AUTOCOMPLETE, modifiers: CONTACT_GROUP_WORDS, forms: ["section"], maxParts: 3 },
    defaultValue: { type: "string" },
    disabled: { type: "boolean" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    labelAccessibilityVisibility: { type: "keyword", values: ["exclusive","visible"] },
    name: { type: "string" },
    placeholder: { type: "string" },
    readOnly: { type: "boolean" },
    required: { type: "boolean" },
    type: { type: "keyword", values: ["mobile"] },
    value: { type: "string", default: "" },
  },
  events: ["blur","change","focus","input"],
  slots: ["accessory"],
};

export const TEXT_AREA_SPEC: ElementSpec = {
  tag: "s-text-area",
  props: {
    autocomplete: { type: "keyword", values: TEXT_AUTOCOMPLETE, modifiers: ADDRESS_GROUP_WORDS, forms: ["section"], maxParts: 2 },
    defaultValue: { type: "string" },
    disabled: { type: "boolean" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    labelAccessibilityVisibility: { type: "keyword", values: ["exclusive","visible"] },
    maxLength: { type: "number" },
    minLength: { type: "number" },
    name: { type: "string" },
    placeholder: { type: "string" },
    readOnly: { type: "boolean" },
    required: { type: "boolean" },
    rows: { type: "number" },
    value: { type: "string", default: "" },
  },
  events: ["blur","change","focus","input"],
  slots: [],
};

export const DATE_FIELD_SPEC: ElementSpec = {
  tag: "s-date-field",
  props: {
    allow: { type: "string" },
    allowDays: { type: "string" },
    autocomplete: { type: "keyword", values: DATE_AUTOCOMPLETE, modifiers: ADDRESS_GROUP_WORDS, forms: ["section"], maxParts: 2 },
    defaultValue: { type: "string" },
    defaultView: { type: "string" },
    disabled: { type: "boolean" },
    disallow: { type: "string" },
    disallowDays: { type: "string" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    name: { type: "string" },
    placeholder: { type: "string" },
    readOnly: { type: "boolean" },
    required: { type: "boolean" },
    value: { type: "string", default: "" },
    view: { type: "string" },
  },
  events: ["blur","change","focus","input","invalid","viewChange"],
  slots: [],
};

export const DATE_PICKER_SPEC: ElementSpec = {
  tag: "s-date-picker",
  props: {
    allow: { type: "string" },
    allowDays: { type: "string" },
    defaultValue: { type: "string" },
    defaultView: { type: "string" },
    disabled: { type: "boolean" },
    disallow: { type: "string" },
    disallowDays: { type: "string" },
    id: { type: "string" },
    name: { type: "string" },
    type: { type: "keyword", values: ["multiple","range","single"], default: "single" },
    value: { type: "string", default: "" },
    view: { type: "string" },
  },
  events: ["blur","change","focus","input","viewChange"],
  slots: [],
};

export const SELECT_SPEC: ElementSpec = {
  tag: "s-select",
  props: {
    autocomplete: { type: "keyword", values: ANY_AUTOCOMPLETE, modifiers: CONTACT_GROUP_WORDS, forms: ["section"], maxParts: 3 },
    disabled: { type: "boolean" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    name: { type: "string" },
    placeholder: { type: "string" },
    required: { type: "boolean" },
    value: { type: "string", default: "" },
  },
  events: ["blur","change","focus"],
  slots: [],
};

export const OPTION_SPEC: ElementSpec = {
  tag: "s-option",
  props: {
    accessibilityLabel: { type: "string" },
    defaultSelected: { type: "boolean" },
    disabled: { type: "boolean" },
    id: { type: "string" },
    selected: { type: "boolean" },
    value: { type: "string", default: "" },
  },
  events: [],
  slots: [],
};

export const CHECKBOX_SPEC: ElementSpec = {
  tag: "s-checkbox",
  props: {
    accessibilityLabel: { type: "string" },
    checked: { type: "boolean" },
    command: { type: "keyword", values: ["--auto","--hide","--show","--toggle"] },
    commandFor: { type: "string" },
    defaultChecked: { type: "boolean" },
    disabled: { type: "boolean" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    name: { type: "string" },
    required: { type: "boolean" },
    value: { type: "string", default: "" },
  },
  events: ["change"],
  slots: ["label"],
};

export const SWITCH_SPEC: ElementSpec = {
  tag: "s-switch",
  props: {
    accessibilityLabel: { type: "string" },
    checked: { type: "boolean" },
    command: { type: "keyword", values: ["--auto","--hide","--show","--toggle"] },
    commandFor: { type: "string" },
    defaultChecked: { type: "boolean" },
    disabled: { type: "boolean" },
    id: { type: "string" },
    label: { type: "string" },
    name: { type: "string" },
    value: { type: "string", default: "" },
  },
  events: ["change"],
  slots: [],
};

export const CHOICE_LIST_SPEC: ElementSpec = {
  tag: "s-choice-list",
  props: {
    disabled: { type: "boolean" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    labelAccessibilityVisibility: { type: "keyword", values: ["exclusive","visible"] },
    multiple: { type: "boolean" },
    name: { type: "string" },
    values: { type: "object" },
    variant: { type: "keyword", values: ["auto","block","grid","inline","list"], default: "auto" },
  },
  events: ["change"],
  slots: [],
};

export const CHOICE_SPEC: ElementSpec = {
  tag: "s-choice",
  props: {
    accessibilityLabel: { type: "string" },
    defaultSelected: { type: "boolean" },
    disabled: { type: "boolean" },
    error: { type: "boolean" },
    id: { type: "string" },
    selected: { type: "boolean" },
    value: { type: "string", default: "" },
  },
  events: [],
  slots: ["details","secondary-content","selected-content"],
};

export const CONSENT_CHECKBOX_SPEC: ElementSpec = {
  tag: "s-consent-checkbox",
  props: {
    accessibilityLabel: { type: "string" },
    checked: { type: "boolean" },
    command: { type: "keyword", values: ["--auto","--hide","--show","--toggle"] },
    commandFor: { type: "string" },
    defaultChecked: { type: "boolean" },
    disabled: { type: "boolean" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    name: { type: "string" },
    policy: { type: "keyword", values: ["sms-marketing"] },
    value: { type: "string", default: "" },
  },
  events: ["change"],
  slots: ["required"],
};

export const CONSENT_PHONE_FIELD_SPEC: ElementSpec = {
  tag: "s-consent-phone-field",
  props: {
    autocomplete: { type: "keyword", values: PHONE_AUTOCOMPLETE, modifiers: CONTACT_GROUP_WORDS, forms: ["section"], maxParts: 3 },
    defaultValue: { type: "string" },
    disabled: { type: "boolean" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    labelAccessibilityVisibility: { type: "keyword", values: ["exclusive","visible"] },
    name: { type: "string" },
    placeholder: { type: "string" },
    policy: { type: "keyword", values: ["sms-marketing"] },
    readOnly: { type: "boolean" },
    required: { type: "boolean" },
    type: { type: "keyword", values: ["mobile"] },
    value: { type: "string", default: "" },
  },
  events: ["blur","change","focus","input"],
  slots: ["accessory"],
};

export const DROP_ZONE_SPEC: ElementSpec = {
  tag: "s-drop-zone",
  props: {
    accept: { type: "string" },
    accessibilityLabel: { type: "string" },
    disabled: { type: "boolean" },
    error: { type: "string" },
    id: { type: "string" },
    label: { type: "string" },
    multiple: { type: "boolean" },
    name: { type: "string" },
    required: { type: "boolean" },
    value: { type: "string", default: "" },
  },
  events: ["change","droprejected","input"],
  slots: [],
};

