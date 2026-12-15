/** The square or round control that checkboxes, radios and choices share. The native input sits invisibly on top, so clicks and keys stay native. */
export const CHECK_VISUAL_STYLES = `
  .box { position: relative; flex-shrink: 0; inline-size: var(--ext-size-control); block-size: var(--ext-size-control); }
  .box .control { position: absolute; inset: 0; z-index: 1; inline-size: 100%; block-size: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .visual { position: absolute; inset: 0; box-sizing: border-box; display: flex; align-items: center; justify-content: center; border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-small); background: var(--ext-color-surface); color: var(--ext-color-on-action); }
  .visual svg { display: block; inline-size: 100%; block-size: 100%; fill: currentColor; opacity: 0; }
  .box[data-kind="radio"] .visual { border-radius: var(--ext-radius-max); }
  .box[data-kind="radio"] .visual svg { display: none; }
  .control:checked + .visual { background: var(--ext-color-action); border-color: var(--ext-color-action); }
  .control:checked + .visual svg { opacity: 1; }
  .box[data-kind="radio"] .control:checked + .visual::after { content: ""; inline-size: 40%; block-size: 40%; border-radius: var(--ext-radius-max); background: var(--ext-color-on-action); }
  .control:focus-visible + .visual { outline: var(--ext-state-focus-width) solid var(--ext-color-action); outline-offset: var(--ext-size-border-base); }
  .control:disabled { cursor: default; }
  :host([data-invalid]) .visual { border-color: var(--ext-color-critical); }
`;
