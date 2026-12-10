// Goes inside s-page. Shown while the price list loads, so the page keeps its heading and breadcrumb.
export function LoadingSection() {
  return (
    <s-section accessibilityLabel="Price list">
      <s-stack direction="inline" gap="small" alignItems="center" justifyContent="center" padding="large">
        <s-spinner size="base" accessibilityLabel="Loading price list" />
        <s-text>Loading price list</s-text>
      </s-stack>
    </s-section>
  );
}

export function LoadErrorBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <s-banner tone="critical" heading="Price list couldn’t be loaded">
      Check your connection and try again
      <s-button slot="secondary-actions" onClick={onRetry}>
        Retry
      </s-button>
    </s-banner>
  );
}

export function SaveErrorBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <s-banner tone="critical" heading="Price list couldn’t be saved">
      Your changes are still here. Try saving again.
      <s-button slot="secondary-actions" onClick={onRetry}>
        Retry
      </s-button>
    </s-banner>
  );
}
