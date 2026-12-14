import {
  describeCleanImportToast,
  describeFailedRows,
  describeFinishedHeading,
  describeTooLargeFile,
  type FileRejectionReason,
} from "./import-job";

export const WRONG_TYPE_MESSAGE = "That file isn’t a CSV. Choose a .csv file.";

export const CLOSING_DOES_NOT_STOP_IMPORT =
  "Closing this page doesn’t stop the import. Open it again to see progress.";

export function readFileRejection(reason: FileRejectionReason, maxFileBytes: number): string {
  if (reason === "wrong-type") return WRONG_TYPE_MESSAGE;
  return describeTooLargeFile(maxFileBytes);
}

export function JobFailedBanner({ onTryAgain }: { onTryAgain: () => void }) {
  return (
    <s-banner tone="critical" heading="Price lists couldn’t be imported">
      Check your connection and try again
      <s-button slot="secondary-actions" onClick={onTryAgain}>
        Try again
      </s-button>
    </s-banner>
  );
}

export function ProgressUnavailableBanner({ onCheckProgress }: { onCheckProgress: () => void }) {
  return (
    <s-banner tone="warning" heading="Import progress can’t be shown">
      The import is still running. Closing this page doesn’t stop it.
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

export function ImportedSection({ importedCount, fileName }: { importedCount: number; fileName: string }) {
  return (
    <s-section heading={describeCleanImportToast(importedCount)}>
      <div className="break-all">
        <s-text>{fileName}</s-text>
      </div>
    </s-section>
  );
}
