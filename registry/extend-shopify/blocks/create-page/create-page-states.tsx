export function CreateFailedBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <s-banner tone="critical" heading="Price list couldn’t be created">
      Your values are still here. Try again
      <s-button slot="secondary-actions" onClick={onRetry}>
        Retry
      </s-button>
    </s-banner>
  );
}

// A timed-out create may still have landed, so this never says that nothing was created.
export function CreateUnfinishedBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <s-banner tone="critical" heading="The save didn’t finish">
      Check the price lists before you try again
      <s-button slot="secondary-actions" onClick={onRetry}>
        Retry
      </s-button>
    </s-banner>
  );
}
