export const DESIGN_CHECKS = {
  easeIn: {
    ruleId: "DES-03",
    message: "Ease-in easing starts slowly, so the interface feels like it lags behind the click.",
    fixHint: "Use ease-out, for example cubic-bezier(.19,.91,.38,1). In Tailwind use ease-out.",
  },
  transitionAll: {
    ruleId: "DES-04",
    message: "`transition: all` animates properties nobody meant to animate.",
    fixHint:
      "Name the properties, for example transition: opacity 150ms, transform 150ms. In Tailwind use transition-colors, transition-opacity or transition-transform.",
  },
  scaleZero: {
    ruleId: "DES-05",
    message: "Entering from scale(0) makes the element appear from nothing.",
    fixHint: "Start from scale(0.95) together with opacity 0, and make the exit faster than the entrance.",
  },
  ungatedHover: {
    ruleId: "DES-09",
    message: "Hover style is not gated by hover capability, so it sticks after a tap on touch screens.",
    fixHint:
      "Wrap it in @media (hover: hover) and (pointer: fine). In Tailwind v4 the hover: variant is already gated, so remove the custom hover variant or arbitrary [&:hover] selector.",
  },
  motionDuration: {
    ruleId: "DES-17",
    message: "Duration is outside 100 to 250 ms.",
    fixHint:
      "Use 100 to 150 ms by default, and up to 250 ms for a panel that enters, such as a popover. In Tailwind use duration-100, duration-150 or duration-200.",
  },
  backdropFilter: {
    ruleId: "DES-27",
    message: "`backdrop-filter` makes a translucent surface. Admin surfaces use flat Shopify tokens.",
    fixHint: "Remove the backdrop filter and use a flat --es-* surface colour. In Tailwind remove backdrop-* utilities.",
  },
  pageLoadAnimation: {
    ruleId: "DES-28",
    message: "Animation plays on page load, because nothing the merchant did triggers it.",
    fixHint:
      "Remove it, or tie it to a state the merchant caused, such as an open popover (data-[state=open]: in Tailwind or a [data-state=open] selector in CSS).",
  },
  rawColour: {
    ruleId: "DES-35",
    message: "Raw colour value. Colour comes from --es-* tokens or a Shopify component.",
    fixHint:
      "Use a token such as var(--es-text) or a Shopify component tone. In Tailwind use token utilities, never palette colours such as bg-red-500.",
  },
} as const;

export type DesignCheckName = keyof typeof DESIGN_CHECKS;

export type RawFlag = {
  check: DesignCheckName;
  offset: number;
  found: string;
};

export type DesignFlag = {
  ruleId: string;
  line: number;
  column: number;
  found: string;
  message: string;
  fixHint: string;
};
