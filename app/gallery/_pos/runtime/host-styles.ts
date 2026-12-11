// The look of the host chrome: placeholder native screens around an extension. Only `var(--pos-...)` values
// from the tokens file, so a device screenshot can change them in one place.

export const HOST_STYLES = `
  .host { position: fixed; inset: 0; box-sizing: border-box; overflow: hidden; background: var(--pos-color-field-fill); color: var(--pos-color-text); font-family: var(--pos-font-family); font-size: var(--pos-font-size-body); line-height: var(--pos-font-line-height); }
  .host *, .host *::before, .host *::after { box-sizing: border-box; }
  .native { color: var(--pos-color-text-hint); font-size: var(--pos-font-size-small); }
  .bar { block-size: var(--pos-size-host-bar-height); inline-size: var(--pos-size-host-bar-width); max-inline-size: 100%; border-radius: var(--pos-radius-pill); background: var(--pos-color-skeleton); }
  .bar-short { inline-size: 50%; }

  .home { display: grid; grid-template-columns: var(--pos-size-host-rail-width) minmax(0, 1fr) var(--pos-size-host-cart-width); block-size: 100%; }
  .home[data-device="iphone"] { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; }
  .rail { display: flex; flex-direction: column; align-items: center; gap: var(--pos-space-large); padding-block: var(--pos-space-large); background: var(--pos-color-surface); border-inline-end: var(--pos-size-divider) solid var(--pos-color-border); }
  .rail-item { inline-size: var(--pos-size-icon-large); block-size: var(--pos-size-icon-large); border-radius: var(--pos-radius-control); background: var(--pos-color-skeleton); }
  .home[data-device="iphone"] .rail { grid-row: 2; flex-direction: row; justify-content: space-around; padding-block: var(--pos-space-base); border-inline-end: 0; border-block-start: var(--pos-size-divider) solid var(--pos-color-border); }
  .home-main { display: flex; flex-direction: column; gap: var(--pos-space-base); min-inline-size: 0; min-block-size: 0; padding: var(--pos-space-base); overflow: auto; }
  .home[data-device="iphone"] .home-main { grid-row: 1; }
  .search { display: flex; align-items: center; flex-shrink: 0; block-size: var(--pos-size-search-height); padding-inline: var(--pos-size-search-padding-inline); border-radius: var(--pos-radius-search); background: var(--pos-color-surface); }
  .tile-grid { display: grid; grid-template-columns: repeat(var(--pos-grid-tile-columns-ipad), minmax(0, 1fr)); grid-auto-rows: var(--pos-size-host-tile-row-height); gap: var(--pos-grid-tile-gap); }
  .home[data-device="iphone"] .tile-grid { grid-template-columns: repeat(var(--pos-grid-tile-columns-iphone), minmax(0, 1fr)); }
  .native-tile { display: flex; flex-direction: column; justify-content: flex-end; gap: var(--pos-space-small); padding: var(--pos-size-tile-padding); border-radius: var(--pos-radius-tile); background: var(--pos-color-surface); box-shadow: 0 0 var(--pos-space-small) var(--pos-color-shadow); }
  .extension-cell { display: flex; flex-direction: column; min-inline-size: 0; }
  .extension-cell > * { flex: 1; }
  .cart { display: flex; flex-direction: column; gap: var(--pos-space-base); padding: var(--pos-space-base); background: var(--pos-color-surface); border-inline-start: var(--pos-size-divider) solid var(--pos-color-border); }
  .home[data-device="iphone"] .cart { display: none; }

  .detail { display: grid; place-items: center; block-size: 100%; }
  .detail-card { display: flex; flex-direction: column; inline-size: var(--pos-modal-ipad-width); max-inline-size: 100%; block-size: var(--pos-modal-ipad-height); max-block-size: 100%; overflow: hidden; border-radius: var(--pos-radius-card); background: var(--pos-color-surface); }
  .detail[data-device="iphone"] .detail-card { inline-size: 100%; block-size: 100%; border-radius: 0; }
  .detail-header { display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; min-block-size: var(--pos-size-page-header-height); padding-inline: var(--pos-size-card-padding-inline); border-block-end: var(--pos-size-divider) solid var(--pos-color-border); }
  .detail-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); flex: 1; min-block-size: 0; overflow: auto; }
  .detail[data-device="iphone"] .detail-body { grid-template-columns: minmax(0, 1fr); align-content: start; }
  .detail-content { display: flex; flex-direction: column; gap: var(--pos-space-base); padding: var(--pos-space-base); }
  .detail-placeholder { display: flex; flex-direction: column; gap: var(--pos-space-base); }
  .detail-actions { display: flex; flex-direction: column; border-inline-start: var(--pos-size-divider) solid var(--pos-color-border); }
  .detail[data-device="iphone"] .detail-actions { border-inline-start: 0; border-block-start: var(--pos-size-divider) solid var(--pos-color-border); }
  .action-row { display: flex; align-items: center; min-block-size: var(--pos-size-host-row-height); padding-inline: var(--pos-space-base); border-block-end: var(--pos-size-divider) solid var(--pos-color-border); }
  .extension-row { padding: var(--pos-space-small) var(--pos-space-base); border-block-end: var(--pos-size-divider) solid var(--pos-color-border); }

  .sheet-layer { position: absolute; inset: 0; display: grid; place-items: center; background: var(--pos-color-scrim); }
  .sheet-layer[data-device="iphone"] { align-items: end; }
  .sheet { display: flex; flex-direction: column; inline-size: var(--pos-modal-ipad-width); max-inline-size: 100%; block-size: var(--pos-modal-ipad-height); max-block-size: 100%; overflow: hidden; border-radius: var(--pos-radius-card); background: var(--pos-color-surface); }
  .sheet-layer[data-device="iphone"] .sheet { inline-size: 100%; block-size: var(--pos-modal-iphone-height); border-end-start-radius: 0; border-end-end-radius: 0; }
  .sheet-mount { display: flex; flex: 1; flex-direction: column; min-block-size: 0; }

  .toast { position: absolute; inset-inline: var(--pos-space-base); inset-block-end: var(--pos-toast-offset); z-index: 2000; inline-size: fit-content; max-inline-size: calc(100% - 2 * var(--pos-space-base)); margin-inline: auto; padding: var(--pos-space-base) var(--pos-space-large); border-radius: var(--pos-toast-radius); background: var(--pos-toast-fill); color: var(--pos-toast-text); text-align: center; }
  .run-error { position: absolute; inset-inline: var(--pos-space-base); inset-block-start: var(--pos-space-base); z-index: 3000; padding: var(--pos-space-base); border-radius: var(--pos-radius-banner); background: var(--pos-color-critical-fill); color: var(--pos-color-critical-text); }
  .run-error strong { display: block; font-weight: var(--pos-font-weight-strong); }
`;
