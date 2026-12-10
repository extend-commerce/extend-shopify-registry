"use client";

import { type InferredColumn } from "@/lib/polish/fill-table/infer-columns";
import { MAXIMUM_SAMPLE_ROWS } from "@/lib/polish/fill-table/read-sample-rows";

import { type PastedTable } from "../_templates/pasted-table";

const ROW_LIMIT = new Intl.NumberFormat("en-US").format(MAXIMUM_SAMPLE_ROWS);

function describeColumns(columns: InferredColumn[]): string {
  return columns.map((column) => `${column.label} (${column.format})`).join(", ");
}

export function PasteJsonPanel({
  text,
  status,
  onChange,
  onReset,
}: {
  text: string;
  status: PastedTable;
  onChange: (text: string) => void;
  onReset: () => void;
}) {
  const errorId = "paste-json-error";
  const hasError = status.outcome === "invalid";

  return (
    <section aria-label="Your data" className="flex flex-col gap-3 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[0.9375rem] font-(--es-font-weight-bold)">Your data</h2>
        <s-button variant="secondary" disabled={text === ""} onClick={onReset}>
          Reset to sample data
        </s-button>
      </div>
      <p className="max-w-[48rem] text-(color:--es-text-secondary)">
        Paste a list of objects from your app, up to {ROW_LIMIT} rows. The preview shows your columns. Your data stays in
        this browser. It is never sent or saved.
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
            {status.rows.length} {status.rows.length === 1 ? "row" : "rows"}. Columns: {describeColumns(status.columns)}.
          </p>
        )}
      </div>
    </section>
  );
}
