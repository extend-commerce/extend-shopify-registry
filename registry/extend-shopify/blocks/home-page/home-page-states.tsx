export function LoadingSection() {
  return (
    <s-section accessibilityLabel="Home">
      <s-stack direction="inline" gap="small" alignItems="center" justifyContent="center" padding="large">
        <s-spinner size="base" accessibilityLabel="Loading home" />
        <s-text>Loading home</s-text>
      </s-stack>
    </s-section>
  );
}

export function MetricsFailedBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <s-banner tone="critical" heading="Metrics couldn’t be loaded">
      Check your connection and try again
      <s-button slot="secondary-actions" onClick={onRetry}>
        Retry
      </s-button>
    </s-banner>
  );
}
