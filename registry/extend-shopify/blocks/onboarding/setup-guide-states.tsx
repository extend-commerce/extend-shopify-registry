// Goes inside s-page. Shown while the merchant's progress loads, so the page keeps its heading.
export function LoadingSection() {
  return (
    <s-section accessibilityLabel="Setup guide">
      <s-stack direction="inline" gap="small" alignItems="center" justifyContent="center" padding="large">
        <s-spinner size="base" accessibilityLabel="Loading setup guide" />
        <s-text>Loading setup guide</s-text>
      </s-stack>
    </s-section>
  );
}

// One quiet line when every step is done. No confetti and no extra motion (DES-23).
// The merchant can remove the guide once setup is complete (ONB-06).
export function CompleteSection({ progressLabel, onRemove }: { progressLabel: string; onRemove: () => void }) {
  return (
    <s-section heading="Setup guide">
      <s-text slot="supplemental" color="subdued">
        {progressLabel}
      </s-text>
      <div role="status">
        <s-stack direction="inline" gap="base" alignItems="center" justifyContent="space-between">
          <s-stack direction="inline" gap="small-200" alignItems="center">
            <s-icon type="check-circle" />
            <s-text>Setup is complete</s-text>
          </s-stack>
          <s-button onClick={onRemove}>Remove guide</s-button>
        </s-stack>
      </div>
    </s-section>
  );
}
