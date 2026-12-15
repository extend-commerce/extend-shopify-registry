import { useRef, useState } from "react";

import { useWcEvent, useWcProperty } from "@/registry/extend-shopify/hooks/use-wc";

import {
  CSV_FILE_ACCEPT,
  ROW_ERROR_PAGE_SIZE,
  classifyChosenFile,
  clampRowErrorPage,
  describeImportProgress,
  getRowErrorPage,
  getRowErrorPageCount,
  hasKnownProgress,
  progressBarValue,
  type FileRejectionReason,
  type ImportRowError,
} from "./import-job";
import { CLOSING_DOES_NOT_STOP_IMPORT, readFileRejection } from "./import-page-states";

// The table cell keeps text on one line and is as wide as that line, so a long problem pushes the Fix
// column out of view. A width to wrap in, normal white space and a break inside long words keep both
// columns on screen at 1000 px. On a phone the table turns into a list, which wraps on its own.
const ROW_ERROR_TEXT_STYLE = { width: "clamp(7rem, 28vw, 28rem)", whiteSpace: "normal", overflowWrap: "anywhere" } as const;

function FileName({ fileName }: { fileName: string }) {
  if (fileName === "") return null;
  return (
    <div className="break-all">
      <s-text>{fileName}</s-text>
    </div>
  );
}

// The drop zone rejects a type that is outside `accept` and fires droprejected without adding the file.
// It has no size prop, so a CSV that is too large arrives on change and the page rejects it.
function PriceListDropZone({
  error,
  maxFileBytes,
  onFileAccepted,
  onFileRejected,
}: {
  error?: string;
  maxFileBytes: number;
  onFileAccepted: (file: File) => void;
  onFileRejected: (reason: FileRejectionReason, fileName: string) => void;
}) {
  const ref = useRef<HTMLElementTagNameMap["s-drop-zone"]>(null);

  useWcEvent(ref, "change", () => {
    const file = ref.current?.files?.[0];
    if (!file) return;
    const outcome = classifyChosenFile(file, maxFileBytes);
    if (outcome === "ready") onFileAccepted(file);
    else onFileRejected(outcome, file.name);
  });
  useWcEvent(ref, "droprejected", () => onFileRejected("wrong-type", ""));

  return (
    <s-drop-zone
      ref={ref}
      label="Price list CSV"
      labelAccessibilityVisibility="exclusive"
      accept={CSV_FILE_ACCEPT}
      error={error}
    />
  );
}

export function FileSection({
  rejection,
  maxFileBytes,
  rejectedFileName,
  onFileAccepted,
  onFileRejected,
  onDownloadSample,
}: {
  rejection?: FileRejectionReason;
  maxFileBytes: number;
  rejectedFileName: string;
  onFileAccepted: (file: File) => void;
  onFileRejected: (reason: FileRejectionReason, fileName: string) => void;
  onDownloadSample: () => void;
}) {
  const error = rejection ? readFileRejection(rejection, maxFileBytes, rejectedFileName) : undefined;

  return (
    <s-section heading="Price list CSV">
      <s-stack gap="base">
        <s-text>Upload a CSV with a name, a currency, and a percent off for each list</s-text>
        <PriceListDropZone
          error={error}
          maxFileBytes={maxFileBytes}
          onFileAccepted={onFileAccepted}
          onFileRejected={onFileRejected}
        />
        <s-stack direction="inline">
          <s-button variant="secondary" onClick={onDownloadSample}>
            Download sample CSV
          </s-button>
        </s-stack>
      </s-stack>
    </s-section>
  );
}

export function ChosenFileSection({ fileName, onChooseAnotherFile }: { fileName: string; onChooseAnotherFile: () => void }) {
  return (
    <s-section heading="Price list CSV">
      <s-box border="base" borderRadius="base" padding="base">
        <s-stack gap="small-200">
          <s-text color="subdued">Chosen file</s-text>
          <FileName fileName={fileName} />
          <s-stack direction="inline">
            <s-button variant="secondary" onClick={onChooseAnotherFile}>
              Change file
            </s-button>
          </s-stack>
        </s-stack>
      </s-box>
    </s-section>
  );
}

function KnownProgress({ done, total }: { done: number; total: number }) {
  const ref = useRef<HTMLElementTagNameMap["s-progress"]>(null);
  useWcProperty(ref, "s-progress", "max", total);
  useWcProperty(ref, "s-progress", "value", progressBarValue(done, total));

  return (
    <s-stack gap="small">
      <s-progress ref={ref} accessibilityLabel="Importing price lists" />
      <s-text>{describeImportProgress(done, total)}</s-text>
    </s-stack>
  );
}

function UnknownProgress({ label }: { label: string }) {
  return (
    <s-stack direction="inline" gap="small" alignItems="center">
      <s-spinner accessibilityLabel={label} />
      <s-text>{label}</s-text>
    </s-stack>
  );
}

export function CancelingSection({ fileName }: { fileName: string }) {
  return (
    <s-section heading="Canceling">
      <s-stack gap="base">
        <FileName fileName={fileName} />
        <UnknownProgress label="Canceling the import" />
        <s-text>Price lists already imported stay imported</s-text>
      </s-stack>
    </s-section>
  );
}

export function ProgressSection({
  fileName,
  mode,
  done,
  total,
}: {
  fileName: string;
  mode: "uploading" | "running";
  done: number | null;
  total: number | null;
}) {
  const known = mode === "running" && hasKnownProgress(done, total);

  return (
    <s-section heading={mode === "uploading" ? "Uploading" : "Importing"}>
      <s-stack gap="base">
        <FileName fileName={fileName} />
        {mode === "uploading" && <UnknownProgress label="Uploading price list CSV" />}
        {mode === "running" && !known && <UnknownProgress label="Importing price lists" />}
        {known && done !== null && total !== null && <KnownProgress done={done} total={total} />}
        {mode === "uploading" ? (
          <s-text>Stay on this page until the upload finishes</s-text>
        ) : (
          <s-text>{CLOSING_DOES_NOT_STOP_IMPORT}</s-text>
        )}
      </s-stack>
    </s-section>
  );
}

export function RowErrorsTable({ rowErrors, fileName }: { rowErrors: readonly ImportRowError[]; fileName: string }) {
  const [requestedPage, setRequestedPage] = useState(1);
  const tableRef = useRef<HTMLElementTagNameMap["s-table"]>(null);
  const page = clampRowErrorPage(requestedPage, rowErrors.length);
  const pageCount = getRowErrorPageCount(rowErrors.length);
  const start = (page - 1) * ROW_ERROR_PAGE_SIZE;

  useWcEvent(tableRef, "nextpage", () => setRequestedPage(page + 1));
  useWcEvent(tableRef, "previouspage", () => setRequestedPage(page - 1));

  return (
    <s-section heading="Rows to fix" padding="none">
      <s-box padding="base">
        <FileName fileName={fileName} />
      </s-box>
      <s-table ref={tableRef} paginate={pageCount > 1} hasPreviousPage={page > 1} hasNextPage={page < pageCount}>
        <s-table-header-row>
          <s-table-header listSlot="kicker">
            Row
          </s-table-header>
          <s-table-header listSlot="primary">Problem</s-table-header>
          <s-table-header listSlot="secondary">Fix</s-table-header>
        </s-table-header-row>
        <s-table-body>
          {getRowErrorPage(rowErrors, page).map((rowError, index) => (
            <s-table-row key={start + index}>
              <s-table-cell>{rowError.rowNumber}</s-table-cell>
              <s-table-cell>
                <div style={ROW_ERROR_TEXT_STYLE}>{rowError.problem}</div>
              </s-table-cell>
              <s-table-cell>
                <div style={ROW_ERROR_TEXT_STYLE}>{rowError.fix}</div>
              </s-table-cell>
            </s-table-row>
          ))}
        </s-table-body>
      </s-table>
    </s-section>
  );
}
