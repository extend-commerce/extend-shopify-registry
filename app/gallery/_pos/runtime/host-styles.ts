// The look of the host chrome: placeholder native screens around an extension. Only `var(--pos-...)` values
// from the tokens file, so a device screenshot can change them in one place. The iPad layouts follow Shopify's
// full iPad screenshots. The iPhone layouts are guesses, since no image shows one.

export const HOST_STYLES = `
  .host { position: fixed; inset: 0; box-sizing: border-box; overflow: hidden; background: var(--pos-color-host-page); color: var(--pos-color-text); font-family: var(--pos-font-family); font-size: var(--pos-font-size-body); line-height: var(--pos-font-line-height); }
  .host[data-mode="dark"] { color-scheme: dark; }
  .host *, .host *::before, .host *::after { box-sizing: border-box; }
  .native { color: var(--pos-color-text-hint); }
  .bar { block-size: var(--pos-size-host-bar-height); inline-size: var(--pos-size-host-bar-width); max-inline-size: 100%; border-radius: var(--pos-radius-pill); background: var(--pos-color-skeleton); }
  .bar-short { inline-size: 50%; }
  .glyph-box { flex-shrink: 0; display: grid; place-items: center; }

  .rail { display: flex; flex-direction: column; align-items: center; padding-block: calc(var(--pos-size-host-status-bar) + var(--pos-space-small)) var(--pos-size-host-bottom-inset); }
  .rail-main { display: flex; flex-direction: column; flex: 1; }
  .rail-item { position: relative; display: grid; place-items: center; inline-size: var(--pos-size-host-rail-width); block-size: var(--pos-size-host-rail-pitch); }
  .rail-item[data-active]::before { content: ""; position: absolute; inset-inline-start: 0; inset-block-start: 50%; inline-size: var(--pos-size-host-rail-indicator-width); block-size: var(--pos-size-host-rail-indicator-height); transform: translateY(-50%); border-start-end-radius: var(--pos-radius-host-control); border-end-end-radius: var(--pos-radius-host-control); background: var(--pos-color-action); }
  .rail-item s-icon { inline-size: var(--pos-size-host-rail-icon); block-size: var(--pos-size-host-rail-icon); }
  .rail-foot { display: flex; flex-direction: column; gap: var(--pos-space-base); }
  .rail-button { display: grid; place-items: center; inline-size: var(--pos-size-host-icon-box); block-size: var(--pos-size-host-icon-box); border-radius: var(--pos-radius-host-control); background: var(--pos-color-surface); }

  .home { display: grid; grid-template-columns: var(--pos-size-host-rail-width) minmax(0, 1fr) var(--pos-size-host-cart-width); block-size: 100%; }
  .home[data-device="iphone"] { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; }
  .home-main { display: flex; flex-direction: column; gap: var(--pos-space-base); min-inline-size: 0; min-block-size: 0; padding-block-start: calc(var(--pos-size-host-status-bar) + var(--pos-space-base)); padding-inline-end: var(--pos-space-base); }
  .home[data-device="iphone"] .home-main { padding-block-start: calc(var(--pos-size-host-status-bar-iphone) + var(--pos-space-small)); padding-inline: var(--pos-space-base); }
  .search { display: flex; align-items: center; gap: var(--pos-size-search-icon-gap); flex-shrink: 0; block-size: var(--pos-size-search-height); padding-inline: var(--pos-size-search-padding-inline); border-radius: var(--pos-radius-host-control); background: var(--pos-color-surface); }
  .search-label { flex: 1; }
  .tile-grid { display: grid; flex: 1; align-content: start; min-block-size: 0; overflow: hidden; grid-template-columns: repeat(var(--pos-grid-tile-columns-ipad), minmax(0, 1fr)); grid-auto-rows: var(--pos-size-host-tile-height); gap: var(--pos-size-host-grid-gap); }
  .home[data-device="iphone"] .tile-grid { grid-template-columns: repeat(var(--pos-grid-tile-columns-iphone), minmax(0, 1fr)); overflow: auto; }
  .native-tile { display: flex; flex-direction: column; justify-content: space-between; padding: var(--pos-size-tile-padding); border-radius: var(--pos-radius-host-tile); background: var(--pos-color-surface); font-size: var(--pos-font-size-tile-heading); font-weight: var(--pos-font-weight-medium); }
  .native-tile-icon { inline-size: var(--pos-size-icon); block-size: var(--pos-size-icon); border-radius: var(--pos-radius-pill); background: var(--pos-color-skeleton); }
  .extension-cell { display: flex; flex-direction: column; min-inline-size: 0; }
  .extension-cell > * { flex: 1; }
  .page-dots { display: flex; justify-content: center; align-items: center; gap: var(--pos-space-small); padding-block: var(--pos-space-base) calc(var(--pos-size-host-bottom-inset) + var(--pos-space-small)); }
  .page-dot { inline-size: var(--pos-size-host-dot); block-size: var(--pos-size-host-dot); border-radius: var(--pos-radius-pill); background: var(--pos-color-host-dot-inactive); }
  .page-dot[data-current] { background: var(--pos-color-text); }
  .home[data-device="iphone"] .page-dots { display: none; }

  .tab-bar { display: flex; justify-content: space-around; align-items: center; block-size: var(--pos-size-host-tab-bar-height); padding-block-end: var(--pos-space-base); background: var(--pos-color-host-panel); }
  .home[data-device="ipad"] .tab-bar { display: none; }
  .home[data-device="iphone"] .rail { display: none; }

  .cart { display: flex; flex-direction: column; gap: var(--pos-space-base); padding: calc(var(--pos-size-host-status-bar) + var(--pos-space-base)) var(--pos-space-base) var(--pos-size-host-bottom-inset); background: var(--pos-color-host-panel); }
  .home[data-device="iphone"] .cart { display: none; }
  .cart-header { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--pos-space-base); block-size: var(--pos-size-search-height); }
  .cart-title { font-size: var(--pos-font-size-host-title); font-weight: var(--pos-font-weight-regular); line-height: var(--pos-font-line-height); }
  .cart-subtitle { font-size: var(--pos-font-size-host-subtitle); color: var(--pos-color-text-secondary); }
  .cart-header-icons { display: flex; align-items: center; gap: var(--pos-space-large); padding-block-start: var(--pos-space-small); padding-inline-end: var(--pos-space-small); }
  .cart-customer { display: flex; align-items: center; gap: var(--pos-space-small-100); }
  .cart-customer .glyph-box { inline-size: var(--pos-size-host-icon-box); block-size: var(--pos-size-host-icon-box); border-radius: var(--pos-radius-host-control); background: var(--pos-color-secondary-fill); }
  .cart-spacer { flex: 1; }
  .checkout { display: flex; align-items: center; justify-content: space-between; block-size: var(--pos-size-host-button-height); padding-inline: var(--pos-space-large); border-radius: var(--pos-radius-host-control); background: var(--pos-color-host-control); color: var(--pos-color-text-hint); }

  .screen-header { display: flex; align-items: center; gap: var(--pos-space-base); flex-shrink: 0; block-size: var(--pos-size-host-header-height); padding-inline: var(--pos-space-base); border-block-end: var(--pos-size-divider) solid var(--pos-color-border); }
  .screen-title, .line-title { font-size: var(--pos-font-size-host-title); font-weight: var(--pos-font-weight-medium); overflow-wrap: anywhere; }
  .line-meta { color: var(--pos-color-text-secondary); font-size: var(--pos-font-size-host-subtitle); }
  .line-price { font-size: var(--pos-font-size-host-title); }
  .native-line { display: flex; justify-content: space-between; gap: var(--pos-space-base); padding-block: var(--pos-space-small); border-block-end: var(--pos-size-divider) solid var(--pos-color-border); }
  .native-line-title { overflow-wrap: anywhere; }
  .screen-body { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); column-gap: var(--pos-size-host-column-gap); align-content: start; flex: 1; min-block-size: 0; padding: var(--pos-size-host-content-padding); overflow: auto; }
  .screen-content { display: flex; flex-direction: column; gap: var(--pos-space-base); min-inline-size: 0; }
  .native-block { display: flex; flex-direction: column; gap: var(--pos-space-small); }
  .screen-actions { display: flex; flex-direction: column; gap: var(--pos-size-host-action-gap); min-inline-size: 0; }
  .action-row { display: flex; align-items: center; gap: var(--pos-space-small-100); block-size: var(--pos-size-host-action-row-height); padding-inline: var(--pos-space-small-100); border-radius: var(--pos-radius-host-control); background: var(--pos-color-secondary-fill); color: var(--pos-color-text-hint); }
  .extension-row { margin-block-start: calc(var(--pos-space-base) - var(--pos-size-host-action-gap)); }
  .extension-row > * { inline-size: 100%; }

  .detail { position: relative; display: grid; grid-template-columns: var(--pos-size-host-rail-width) minmax(0, 1fr); block-size: 100%; }
  .detail[data-device="iphone"] { grid-template-columns: minmax(0, 1fr); }
  .detail[data-device="iphone"] .rail { display: none; }
  .detail-scrim { position: absolute; inset: 0; background: var(--pos-color-scrim); }
  .detail-layer { position: absolute; inset: 0; display: grid; place-items: center; }
  .detail-card { display: flex; flex-direction: column; inline-size: var(--pos-modal-ipad-width); max-inline-size: 100%; block-size: var(--pos-modal-ipad-height); max-block-size: 100%; overflow: hidden; border-radius: var(--pos-radius-host-sheet); background: var(--pos-color-surface); }
  .detail[data-device="iphone"] .detail-card { inline-size: 100%; block-size: 100%; border-radius: 0; padding-block-start: var(--pos-size-host-status-bar-iphone); }
  .detail[data-device="iphone"] .screen-body, .post-screen[data-device="iphone"] .screen-body { grid-template-columns: minmax(0, 1fr); row-gap: var(--pos-space-base); }

  .post-screen { display: flex; flex-direction: column; block-size: 100%; padding-block-start: var(--pos-size-host-status-bar); background: var(--pos-color-surface); }
  .post-screen[data-device="iphone"] { padding-block-start: var(--pos-size-host-status-bar-iphone); }
  .post-footer { flex-shrink: 0; padding: 0 var(--pos-space-base) var(--pos-size-host-bottom-inset); }
  .done-button { display: grid; place-items: center; block-size: var(--pos-size-host-button-height); border-radius: var(--pos-radius-host-control); background: var(--pos-color-action); color: var(--pos-color-on-action); font-weight: var(--pos-font-weight-medium); }

  .sheet-layer { position: absolute; inset: 0; display: grid; place-items: center; background: var(--pos-color-scrim); }
  .sheet { display: flex; flex-direction: column; inline-size: var(--pos-modal-ipad-width); max-inline-size: 100%; block-size: var(--pos-modal-ipad-height); max-block-size: 100%; overflow: hidden; border-radius: var(--pos-radius-host-sheet); background: var(--pos-color-surface); }
  .sheet-layer[data-device="iphone"] .sheet { inline-size: 100%; block-size: 100%; border-radius: 0; padding-block-start: var(--pos-size-host-status-bar-iphone); }
  .sheet-mount { position: relative; display: flex; flex: 1; flex-direction: column; min-block-size: 0; }
  .screen-layer { position: absolute; inset: 0; display: flex; flex-direction: column; min-block-size: 0; }
  .screen-layer[data-covered] { visibility: hidden; }

  .toast { position: absolute; inset-inline: var(--pos-space-base); inset-block-end: var(--pos-toast-offset); z-index: 2000; inline-size: fit-content; max-inline-size: calc(100% - 2 * var(--pos-space-base)); margin-inline: auto; padding: var(--pos-space-base) var(--pos-space-large); border-radius: var(--pos-toast-radius); background: var(--pos-toast-fill); color: var(--pos-toast-text); text-align: center; }
  .run-error { position: absolute; inset-inline: var(--pos-space-base); inset-block-start: var(--pos-space-base); z-index: 3000; padding: var(--pos-space-base); border-radius: var(--pos-radius-banner); background: var(--pos-color-critical-fill); color: var(--pos-color-critical-text); }
  .run-error strong { display: block; font-weight: var(--pos-font-weight-strong); }
`;
