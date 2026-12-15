"use client";

import { useEffect, useState } from "react";

import { type ImportJob } from "@/registry/extend-shopify/blocks/import-page/import-job";
import { ImportPage } from "@/registry/extend-shopify/blocks/import-page/import-page";

import { getImportPageScene, SAMPLE_FILE_NAME, SAMPLE_PRICE_LIST_CSV } from "./import-page-sample-data";
import { type PreviewSelection } from "./preview-definitions";

function downloadText(fileName: string, contents: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function fileNameFrom(job: ImportJob): string {
  return job.phase === "empty" ? SAMPLE_FILE_NAME : job.fileName;
}

const CANCEL_CONFIRM_DELAY_MS = 1200;

export function ImportPagePreview({ selection }: { selection: PreviewSelection }) {
  const [job, setJob] = useState<ImportJob>(() => getImportPageScene(selection.state));
  // Set only when the merchant presses Cancel import, so opening the canceling state does not move on by itself.
  const [importedBeforeCancel, setImportedBeforeCancel] = useState<number | null>(null);

  useEffect(() => {
    if (job.phase !== "canceling" || importedBeforeCancel === null) return;
    const timer = setTimeout(
      () => setJob({ phase: "canceled", fileName: job.fileName, importedCount: importedBeforeCancel }),
      CANCEL_CONFIRM_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [job, importedBeforeCancel]);

  function cancel(): void {
    setImportedBeforeCancel(job.phase === "running" && job.done !== null ? job.done : 0);
    setJob({ phase: "canceling", fileName: fileNameFrom(job) });
  }

  return (
    <ImportPage
      job={job}
      backHref="#price-lists"
      onFileAccepted={(file) => setJob({ phase: "ready", fileName: file.name })}
      onFileRejected={(reason, fileName) => setJob({ phase: "rejected", reason, fileName })}
      onStart={() => {
        if (job.phase !== "ready") return;
        setJob({ phase: "uploading", fileName: job.fileName });
      }}
      onCancel={cancel}
      onTryAgain={() => setJob({ phase: "running", fileName: fileNameFrom(job), done: null, total: null })}
      onChooseAnotherFile={() => setJob({ phase: "empty" })}
      onCheckProgress={() => setJob({ phase: "running", fileName: fileNameFrom(job), done: 40, total: 200 })}
      onDownloadRowErrors={(csv) => downloadText("price-list-row-errors.csv", csv)}
      onDownloadSample={() => downloadText("price-list-sample.csv", SAMPLE_PRICE_LIST_CSV)}
    />
  );
}
