"use client";

import { buildRowErrorsCsv, MAX_IMPORT_FILE_BYTES, type FileRejectionReason, type ImportJob } from "./import-job";
import { FileSection, ProgressSection, RowErrorsTable } from "./import-page-sections";
import { ImportedSection, JobFailedBanner, ProgressUnavailableBanner, RowErrorsBanner } from "./import-page-states";

export type ImportPageProps = {
  /** The latest view of the job. The app loads this from its server, including when the merchant comes back. */
  job: ImportJob;
  backHref: string;
  /** Files larger than this are rejected before upload. Defaults to 15 megabytes. */
  maxFileBytes?: number;
  onFileAccepted: (file: File) => void;
  onFileRejected: (reason: FileRejectionReason, fileName: string) => void;
  onStart: () => void;
  /** Stops the job. Leaving the page must not call this. */
  onCancel: () => void;
  onTryAgain: () => void;
  onCheckProgress: () => void;
  onDownloadRowErrors: (csv: string) => void;
  onDownloadSample: () => void;
};

function fileNameOf(job: ImportJob): string {
  return job.phase === "empty" ? "" : job.fileName;
}

export function ImportPage({
  job,
  backHref,
  maxFileBytes = MAX_IMPORT_FILE_BYTES,
  onFileAccepted,
  onFileRejected,
  onStart,
  onCancel,
  onTryAgain,
  onCheckProgress,
  onDownloadRowErrors,
  onDownloadSample,
}: ImportPageProps) {
  const choosingFile = job.phase === "empty" || job.phase === "rejected" || job.phase === "ready";
  const running = job.phase === "uploading" || job.phase === "running" || job.phase === "progress-unavailable";
  const failedRows = job.phase === "finished" ? job.rowErrors : [];

  return (
    <s-page heading="Import price lists">
      <s-link slot="breadcrumb-actions" href={backHref}>
        Price lists
      </s-link>
      {job.phase === "ready" && (
        <s-button slot="primary-action" variant="primary" onClick={onStart}>
          Start import
        </s-button>
      )}
      {running && (
        <s-button slot="secondary-actions" variant="secondary" onClick={onCancel}>
          Cancel import
        </s-button>
      )}
      {job.phase === "finished" && failedRows.length > 0 && (
        <s-button slot="secondary-actions" variant="secondary" onClick={onTryAgain}>
          Try again
        </s-button>
      )}
      {job.phase === "failed" && <JobFailedBanner onTryAgain={onTryAgain} />}
      {job.phase === "progress-unavailable" && <ProgressUnavailableBanner onCheckProgress={onCheckProgress} />}
      {job.phase === "finished" && failedRows.length > 0 && (
        <RowErrorsBanner
          importedCount={job.importedCount}
          failedCount={failedRows.length}
          onDownload={() => onDownloadRowErrors(buildRowErrorsCsv(failedRows))}
        />
      )}
      {choosingFile && (
        <FileSection
          fileName={fileNameOf(job)}
          rejection={job.phase === "rejected" ? job.reason : undefined}
          maxFileBytes={maxFileBytes}
          mode={job.phase === "empty" ? "empty" : "chosen"}
          onFileAccepted={onFileAccepted}
          onFileRejected={onFileRejected}
          onDownloadSample={onDownloadSample}
        />
      )}
      {job.phase === "uploading" && <ProgressSection fileName={job.fileName} mode="uploading" done={null} total={null} />}
      {job.phase === "running" && <ProgressSection fileName={job.fileName} mode="running" done={job.done} total={job.total} />}
      {job.phase === "finished" && failedRows.length === 0 && (
        <ImportedSection importedCount={job.importedCount} fileName={job.fileName} />
      )}
      {failedRows.length > 0 && <RowErrorsTable rowErrors={failedRows} fileName={fileNameOf(job)} />}
    </s-page>
  );
}
