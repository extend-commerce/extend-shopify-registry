// Goes inside s-page. Shown while the settings load, so the page keeps its heading.
export function LoadingSection() {
  return (
    <s-section accessibilityLabel="Settings">
      <s-stack direction="inline" gap="small" alignItems="center" justifyContent="center" padding="large">
        <s-spinner size="base" accessibilityLabel="Loading settings" />
        <s-text>Loading settings</s-text>
      </s-stack>
    </s-section>
  );
}

export function LoadErrorBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <s-banner tone="critical" heading="Settings couldn’t be loaded">
      Check your connection and try again
      <s-button slot="secondary-actions" onClick={onRetry}>
        Retry
      </s-button>
    </s-banner>
  );
}

export function SaveErrorBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <s-banner tone="critical" heading="Settings couldn’t be saved">
      Your changes are still here. Try saving again.
      <s-button slot="secondary-actions" onClick={onRetry}>
        Retry
      </s-button>
    </s-banner>
  );
}
