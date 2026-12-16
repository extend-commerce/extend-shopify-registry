import {
  describeCanceledImport,
  describeCleanImportToast,
  describeFailedImport,
  describeFailedRows,
  describeFinishedHeading,
  describeTooLargeFile,
  describeWrongType,
  type FileRejectionReason,
} from "./import-job";

export const CLOSING_DOES_NOT_STOP_IMPORT =
  "Closing this page doesn’t stop the import. Open it again to see progress.";

export function readFileRejection(reason: FileRejectionReason, maxFileBytes: number, fileName: string): string {
  if (reason === "wrong-type") return describeWrongType(fileName);
  return describeTooLargeFile(maxFileBytes, fileName);
}

export function JobFailedBanner({
  importedCount,
  canDownloadRowErrors,
  onTryAgain,
  onDownloadRowErrors,
}: {
  importedCount: number | null;
  canDownloadRowErrors: boolean;
  onTryAgain: () => void;
  onDownloadRowErrors: () => void;
}) {
  return (
    <s-banner tone="critical" heading="The import stopped">
      {describeFailedImport(importedCount)}
      <s-button slot="secondary-actions" onClick={onTryAgain}>
        Try again
      </s-button>
      {canDownloadRowErrors && (
        <s-button slot="secondary-actions" onClick={onDownloadRowErrors}>
          Download row errors
        </s-button>
      )}
    </s-banner>
  );
}

export function ProgressUnavailableBanner({ onCheckProgress }: { onCheckProgress: () => void }) {
  return (
    <s-banner tone="warning" heading="Import progress can’t be shown">
      The import may still be running. It doesn’t need this page open.
      <s-button slot="secondary-actions" onClick={onCheckProgress}>
        Check progress
      </s-button>
    </s-banner>
  );
}

export function RowErrorsBanner({
  importedCount,
  failedCount,
  onDownload,
}: {
  importedCount: number;
  failedCount: number;
  onDownload: () => void;
}) {
  return (
    <s-banner tone={importedCount === 0 ? "critical" : "warning"} heading={describeFinishedHeading(importedCount, failedCount)}>
      {describeFailedRows(importedCount, failedCount)}
      <s-button slot="secondary-actions" onClick={onDownload}>
        Download row errors
      </s-button>
    </s-banner>
  );
}

export function CanceledBanner({ importedCount }: { importedCount: number }) {
  return (
    <s-banner tone="info" heading="Import canceled">
      {describeCanceledImport(importedCount)}
    </s-banner>
  );
}

export function ImportedSection({ importedCount, fileName }: { importedCount: number; fileName: string }) {
  return (
    <s-section heading={describeCleanImportToast(importedCount)}>
      <div className="break-all">
        <s-text>{fileName}</s-text>
      </div>
    </s-section>
  );
}
