"use client";

import { MAXIMUM_SAMPLE_ROWS } from "@/lib/polish/fill-table/read-sample-rows";
import { DEFAULT_RESOURCE } from "@/lib/polish/fill-table/derive-list-page-config";
import { type Resource } from "@/registry/extend-shopify/blocks/list-page/list-page-types";

import { type PastedTable } from "../_templates/pasted-table";

const ROW_LIMIT = new Intl.NumberFormat("en-US").format(MAXIMUM_SAMPLE_ROWS);
const INPUT_CLASS =
  "w-full rounded-(--es-input-radius) border border-(color:--es-input-border) bg-(--es-input-bg-surface) px-3 py-1 outline-offset-1 focus-visible:outline-2 focus-visible:outline-(--es-border-focus)";

function describeColumns(table: Extract<PastedTable, { outcome: "rows" }>): string {
  return table.config.columns.map((column) => `${column.label} (${column.format})`).join(", ");
}

function ResourceField({
  id,
  label,
  placeholder,
  value,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex min-w-48 flex-1 flex-col gap-1">
      <label htmlFor={id} className="font-(--es-font-weight-medium)">
        {label}
      </label>
      <input id={id} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className={INPUT_CLASS} />
    </div>
  );
}

export function PasteJsonPanel({
  text,
  status,
  resource,
  onChange,
  onResourceChange,
  onReset,
}: {
  text: string;
  status: PastedTable;
  /** What the person typed. An empty field falls back to the default name. */
  resource: Resource;
  onChange: (text: string) => void;
  onResourceChange: (resource: Resource) => void;
  onReset: () => void;
}) {
  const errorId = "paste-json-error";
  const hasError = status.outcome === "invalid";

  return (
    <section aria-label="Your data" className="flex flex-col gap-3 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[0.9375rem] font-(--es-font-weight-bold)">Your data</h2>
        <s-button variant="secondary" disabled={text === "" && resource.singular === "" && resource.plural === ""} onClick={onReset}>
          Reset to sample data
        </s-button>
      </div>
      <p className="max-w-[48rem] text-(color:--es-text-secondary)">
        Paste a list of objects from your app, up to {ROW_LIMIT} rows. The preview becomes the whole list page with your
        columns, and builds its search, filters and sorts from them. Your data stays in this browser. It is never sent or
        saved.
      </p>
      <label htmlFor="paste-json-input" className="font-(--es-font-weight-medium)">
        Sample rows (JSON)
      </label>
      <textarea
        id="paste-json-input"
        value={text}
        onChange={(event) => onChange(event.target.value)}
        rows={8}
        spellCheck={false}
        aria-invalid={hasError}
        aria-describedby={errorId}
        placeholder='[{ "name": "Ada", "total": { "amount": "20.00", "currencyCode": "USD" } }]'
        className="w-full resize-y rounded-(--es-input-radius) border border-(color:--es-input-border) bg-(--es-input-bg-surface) p-3 font-mono text-[length:var(--es-font-size-small)] outline-offset-1 focus-visible:outline-2 focus-visible:outline-(--es-border-focus) aria-invalid:border-(color:--es-border-critical)"
      />
      <div id={errorId} aria-live="polite" className="min-h-6">
        {status.outcome === "invalid" && <p className="text-(color:--es-text-critical)">{status.message}</p>}
        {status.outcome === "rows" && (
          <p className="text-(color:--es-text-secondary)">
            {status.rows.length} {status.rows.length === 1 ? "row" : "rows"}. Columns: {describeColumns(status)}.
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        <ResourceField
          id="resource-singular"
          label="Resource name, one"
          placeholder={DEFAULT_RESOURCE.singular}
          value={resource.singular}
          onChange={(singular) => onResourceChange({ ...resource, singular })}
        />
        <ResourceField
          id="resource-plural"
          label="Resource name, many"
          placeholder={DEFAULT_RESOURCE.plural}
          value={resource.plural}
          onChange={(plural) => onResourceChange({ ...resource, plural })}
        />
      </div>
      <p className="text-(color:--es-text-secondary)">
        Names the page, like Create order and Search orders. Leave them empty to use {DEFAULT_RESOURCE.singular} and{" "}
        {DEFAULT_RESOURCE.plural}.
      </p>
    </section>
  );
}
