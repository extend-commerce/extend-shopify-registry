# How fast Shopify's App Home components move

Ticket #14. Measured 2026-12-10.

**Method.** A plain local page loaded `polaris-2.js` from the Shopify CDN (919,721 bytes, hash comment `6e07695b`). I read computed `transition-*` and `animation-*` styles inside the open shadow roots. I triggered each interaction and read the running animations through `getAnimations()`. I read the `prefers-reduced-motion` rules from the component CSS, then rewrote those media conditions to always match and re-read the styles. I could not set the OS preference itself. Everything rendered in the `admin-next` variant.

Easing tokens: ease-out `cubic-bezier(.19,.91,.38,1)`, emphasized `cubic-bezier(.2,.8,0,1)`, in-out `cubic-bezier(.42,0,.58,1)`, ease `cubic-bezier(.25,.1,.25,1)`.

| Component | Property | Duration | Easing | Reduced motion | Measured by |
|---|---|---|---|---|---|
| s-button | background-color, box-shadow, transform (press is scale .97) | 400 ms | emphasized | Honours: none | computed, rewrite |
| s-popover | opacity, transform (scale .95 to 1) | 250 ms | ease-out | Fade kept, scale dropped | `getAnimations`, rewrite |
| s-modal | opacity, transform (translateY 24px, scale .96), filter | 150 ms, open and close | emphasized | Fade kept, rest dropped | `getAnimations`, rewrite |
| s-modal backdrop | background-color | 200 ms in, 100 ms out | linear in, ease out | Ignores | `getAnimations`, rewrite |
| s-select | none (native `<select>`) | none | none | Nothing to honour | computed |
| s-checkbox | background-color, box-shadow | 100 ms | ease-out | Honours: none | `getAnimations`, rewrite |
| s-checkbox | check mark draw | 150 ms | linear | Honours: 0 ms | `getAnimations`, rewrite |
| s-switch | track colour | 100 ms | in-out | Ignores | `getAnimations`, rewrite |
| s-switch | thumb transform | 250 ms | springy `linear()`, overshoots to 1.077 | Ignores | `getAnimations`, rewrite |
| s-banner dismiss | button fade | 100 ms | ease | Honours: none | computed, rewrite |
| s-banner dismiss | banner itself | none, it gets `hidden` at once | none | Nothing to honour | 8 samples, 40 ms apart |

Also: icons fade in over 100 ms (linear) on first render, only under `no-preference`. Old non-`admin-next` rules ship in the script (button `transition: none`, modal 250 ms) but did not apply here.

**Recommendation.** Shopify's small state changes match the 100 to 150 ms rule: checkbox 100, switch colour 100, banner fade 100, modal 150. Its floating surfaces and buttons are slower: popover and switch thumb 250, button 400. Keep 100 to 150 ms by default and allow up to 250 ms for a panel that enters, never 400. Default easing `cubic-bezier(.19,.91,.38,1)`, which Shopify uses most. Use `cubic-bezier(.2,.8,0,1)` only beside `s-button` or `s-modal`. For reduced motion, copy s-popover and s-modal: keep the opacity fade, drop transform and filter. Do not copy the s-switch, which ignores the preference.

**Not verified.** The real OS reduced-motion setting (the rewrite stands in for it). Button hover, which I did not trigger: the 400 ms applies to hover colour by inference from the base rule. The native select list, which the OS draws. Shopify can change these values at any time.
