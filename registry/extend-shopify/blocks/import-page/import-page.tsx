"use client";

import { buildRowErrorsCsv, MAX_IMPORT_FILE_BYTES, type FileRejectionReason, type ImportJob, type ImportRowError } from "./import-job";
import { CancelingSection, ChosenFileSection, FileSection, ProgressSection, RowErrorsTable } from "./import-page-sections";
import {
  CanceledBanner,
  ImportedSection,
  JobFailedBanner,
  ProgressUnavailableBanner,
  RowErrorsBanner,
} from "./import-page-states";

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
  /** Runs the same file again after the server stopped the job. */
  onTryAgain: () => void;
  /** Goes back to choosing a file: a different file, a fixed file or another import. */
  onChooseAnotherFile: () => void;
  onCheckProgress: () => void;
  onDownloadRowErrors: (csv: string) => void;
  onDownloadSample: () => void;
};

function fileNameOf(job: ImportJob): string {
  return job.phase === "empty" ? "" : job.fileName;
}

function rowErrorsOf(job: ImportJob): ImportRowError[] {
  return job.phase === "finished" || job.phase === "failed" ? job.rowErrors : [];
}

function PageActions({
  job,
  backHref,
  hasRowErrors,
  onStart,
  onCancel,
  onChooseAnotherFile,
}: {
  job: ImportJob;
  backHref: string;
  hasRowErrors: boolean;
  onStart: () => void;
  onCancel: () => void;
  onChooseAnotherFile: () => void;
}) {
  const isRunning = job.phase === "uploading" || job.phase === "running" || job.phase === "progress-unavailable";
  const isDone = job.phase === "canceled" || (job.phase === "finished" && !hasRowErrors);
  return (
    <>
      {job.phase === "ready" && (
        <s-button slot="primary-action" variant="primary" onClick={onStart}>
          Start import
        </s-button>
      )}
      {isRunning && (
        <s-button slot="secondary-actions" variant="secondary" onClick={onCancel}>
          Cancel import
        </s-button>
      )}
      {isDone && (
        <>
          <s-button slot="primary-action" variant="primary" href={backHref}>
            View price lists
          </s-button>
          <s-button slot="secondary-actions" variant="secondary" onClick={onChooseAnotherFile}>
            Import another file
          </s-button>
        </>
      )}
      {job.phase === "finished" && hasRowErrors && (
        <s-button slot="primary-action" variant="primary" onClick={onChooseAnotherFile}>
          Upload fixed file
        </s-button>
      )}
    </>
  );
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
  onChooseAnotherFile,
  onCheckProgress,
  onDownloadRowErrors,
  onDownloadSample,
}: ImportPageProps) {
  const rowErrors = rowErrorsOf(job);
  const downloadRowErrors = () => onDownloadRowErrors(buildRowErrorsCsv(rowErrors));

  return (
    <s-page heading="Import price lists">
      <s-link slot="breadcrumb-actions" href={backHref}>
        Price lists
      </s-link>
      <PageActions
        job={job}
        backHref={backHref}
        hasRowErrors={rowErrors.length > 0}
        onStart={onStart}
        onCancel={onCancel}
        onChooseAnotherFile={onChooseAnotherFile}
      />
      {job.phase === "failed" && (
        <JobFailedBanner
          importedCount={job.importedCount}
          canDownloadRowErrors={rowErrors.length > 0}
          onTryAgain={onTryAgain}
          onDownloadRowErrors={downloadRowErrors}
        />
      )}
      {job.phase === "progress-unavailable" && <ProgressUnavailableBanner onCheckProgress={onCheckProgress} />}
      {job.phase === "canceled" && <CanceledBanner importedCount={job.importedCount} />}
      {job.phase === "finished" && rowErrors.length > 0 && (
        <RowErrorsBanner importedCount={job.importedCount} failedCount={rowErrors.length} onDownload={downloadRowErrors} />
      )}
      {(job.phase === "empty" || job.phase === "rejected") && (
        <FileSection
          rejection={job.phase === "rejected" ? job.reason : undefined}
          rejectedFileName={job.phase === "rejected" ? job.fileName : ""}
          maxFileBytes={maxFileBytes}
          onFileAccepted={onFileAccepted}
          onFileRejected={onFileRejected}
          onDownloadSample={onDownloadSample}
        />
      )}
      {job.phase === "ready" && <ChosenFileSection fileName={job.fileName} onChooseAnotherFile={onChooseAnotherFile} />}
      {job.phase === "uploading" && <ProgressSection fileName={job.fileName} mode="uploading" done={null} total={null} />}
      {job.phase === "running" && <ProgressSection fileName={job.fileName} mode="running" done={job.done} total={job.total} />}
      {job.phase === "canceling" && <CancelingSection fileName={job.fileName} />}
      {job.phase === "finished" && rowErrors.length === 0 && (
        <ImportedSection importedCount={job.importedCount} fileName={job.fileName} />
      )}
      {rowErrors.length > 0 && <RowErrorsTable rowErrors={rowErrors} fileName={fileNameOf(job)} />}
    </s-page>
  );
}
