// The stand-in pages are quiet grey drawings with real text. Every look value is a var(--ext-...) from the tokens file.
export const HOST_STYLES = `
  html, body { block-size: 100%; margin: 0; }
  .host { position: relative; min-block-size: 100%; background: var(--ext-color-page); color: var(--ext-color-text); font-family: var(--ext-font-family); font-size: var(--ext-font-size-body); line-height: var(--ext-font-line-height); }
  .host[data-surface="account"] { background: var(--ext-color-account-page); }
  .host[data-surface="checkout"] { background: var(--ext-color-surface); }
  .host h1, .host h2, .host h3, .host p { margin: 0; }
  .bar { display: flex; align-items: center; gap: var(--ext-space-large); padding: var(--ext-space-base) var(--ext-space-large); background: var(--ext-color-surface); border-block-end: var(--ext-size-border-base) solid var(--ext-color-border-subdued); }
  .shop { font-size: var(--ext-font-size-heading); font-weight: var(--ext-font-weight-heading); }
  .nav { display: flex; gap: var(--ext-space-base); color: var(--ext-color-text-subdued); }
  .nav [aria-current="page"] { color: var(--ext-color-text); font-weight: var(--ext-font-weight-strong); }
  .columns { display: flex; justify-content: center; gap: var(--ext-space-large-300); padding: var(--ext-space-large-200) var(--ext-space-large); }
  .main { display: flex; flex-direction: column; gap: var(--ext-space-base); flex: 0 1 var(--ext-size-host-main); min-inline-size: 0; }
  .summary-column { flex: 0 0 var(--ext-size-host-summary); min-inline-size: 0; padding: var(--ext-space-base); background: var(--ext-color-page); }
  .card { display: flex; flex-direction: column; gap: var(--ext-space-small); padding: var(--ext-space-base); background: var(--ext-color-surface); border: var(--ext-size-border-base) solid var(--ext-color-border-subdued); border-radius: var(--ext-radius-base); }
  .card h2 { font-size: var(--ext-font-size-body); font-weight: var(--ext-font-weight-strong); }
  .ph { block-size: var(--ext-size-host-placeholder-line); border-radius: var(--ext-radius-small); background: var(--ext-color-skeleton); }
  .ph-short { inline-size: 30%; }
  .ph-medium { inline-size: 60%; }
  .ph-long { inline-size: 90%; }
  .field { padding: var(--ext-space-small); border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-small); color: var(--ext-color-text-subdued); }
  .pay { inline-size: 100%; min-block-size: var(--ext-size-button-height); padding-inline: var(--ext-space-base); border: 0; border-radius: var(--ext-radius-button); background: var(--ext-color-action); color: var(--ext-color-on-action); font: inherit; font-weight: var(--ext-font-weight-strong); cursor: default; }
  .mount { min-inline-size: 0; }
  .mount:empty { display: none; }
  .summary { display: flex; flex-direction: column; gap: var(--ext-space-small); }
  .summary-line { display: flex; align-items: center; gap: var(--ext-space-small); }
  .thumbnail { position: relative; flex-shrink: 0; inline-size: var(--ext-size-host-thumbnail); block-size: var(--ext-size-host-thumbnail); border-radius: var(--ext-radius-base); background: var(--ext-color-skeleton); border: var(--ext-size-border-base) solid var(--ext-color-border-subdued); }
  .quantity { position: absolute; inset-block-start: calc(var(--ext-space-small-100) * -1); inset-inline-end: calc(var(--ext-space-small-100) * -1); padding-inline: var(--ext-space-small-300); border-radius: var(--ext-radius-max); background: var(--ext-color-scrim); color: var(--ext-color-on-action); font-size: var(--ext-font-size-small); }
  .summary-title { flex: 1; min-inline-size: 0; overflow-wrap: anywhere; }
  .summary-subtitle { color: var(--ext-color-text-subdued); font-size: var(--ext-font-size-small); }
  .summary-row { display: flex; justify-content: space-between; gap: var(--ext-space-base); }
  .summary-total { font-size: var(--ext-font-size-heading); font-weight: var(--ext-font-weight-heading); }
  .summary-toggle { display: flex; justify-content: space-between; align-items: center; inline-size: 100%; padding: var(--ext-space-small) var(--ext-space-base); border: var(--ext-size-border-base) solid var(--ext-color-border-subdued); border-radius: var(--ext-radius-base); background: var(--ext-color-surface); color: var(--ext-color-link); font: inherit; cursor: pointer; }
  .heading-row { display: flex; flex-direction: column; gap: var(--ext-space-small-300); }
  .page-heading { font-size: var(--ext-font-size-heading); font-weight: var(--ext-font-weight-heading); }
  .subdued { color: var(--ext-color-text-subdued); }
  .account { display: flex; flex-direction: column; gap: var(--ext-space-base); max-inline-size: var(--ext-size-page-large); margin-inline: auto; padding: var(--ext-space-large-200) var(--ext-space-large); }
  .table { display: flex; flex-direction: column; }
  .table-row { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; align-items: center; gap: var(--ext-space-base); padding: var(--ext-space-small) var(--ext-space-base); border-block-end: var(--ext-size-divider) solid var(--ext-color-border-subdued); }
  .table-head { color: var(--ext-color-text-subdued); font-size: var(--ext-font-size-small); }
  .row-action { min-inline-size: 0; }
  .modal-layer { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; padding: var(--ext-space-base); background: var(--ext-color-scrim); }
  .modal-layer > div { inline-size: 100%; max-inline-size: var(--ext-size-action-width); }
  .notice, .toast, .run-error { position: fixed; inset-inline: var(--ext-space-base); padding: var(--ext-space-small) var(--ext-space-base); border-radius: var(--ext-radius-base); }
  .notice { inset-block-end: var(--ext-space-base); background: var(--ext-color-text); color: var(--ext-color-surface); }
  .toast { inset-block-start: var(--ext-space-base); background: var(--ext-color-text); color: var(--ext-color-surface); }
  .run-error { inset-block-end: var(--ext-space-base); background: var(--ext-color-critical-fill); color: var(--ext-color-critical-text); border: var(--ext-size-border-base) solid var(--ext-color-critical); }
  .run-error strong { display: block; }
  .host[data-width="mobile"] .columns { flex-direction: column; gap: var(--ext-space-base); padding: var(--ext-space-base); }
  .host[data-width="mobile"] .main { flex-basis: auto; }
  .host[data-width="mobile"] .summary-column { flex-basis: auto; padding: 0; background: none; }
  .host[data-width="mobile"] .bar { padding: var(--ext-space-small) var(--ext-space-base); }
  .host[data-width="mobile"] .account { padding: var(--ext-space-base); }
  .host[data-width="mobile"] .table-row { grid-template-columns: 1fr 1fr; }
  .host[data-width="mobile"] .table-head { display: none; }
  .host[data-width="mobile"] .cell-hide-mobile { display: none; }
`;
