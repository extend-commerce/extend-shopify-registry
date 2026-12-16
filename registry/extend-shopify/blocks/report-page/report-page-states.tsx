import { canOfferLongerRange, emptyRangeHeading, type ReportRange } from "./report-range";

export function LoadingReport() {
  return (
    <s-section accessibilityLabel="Price list report">
      <s-stack direction="inline" gap="small" alignItems="center" justifyContent="center" padding="large">
        <s-spinner size="base" accessibilityLabel="Loading report" />
        <s-text>Loading report</s-text>
      </s-stack>
    </s-section>
  );
}

export function ReportFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <s-banner tone="critical" heading="Report couldn’t be loaded">
      Load it again to see the numbers
      <s-button slot="secondary-actions" onClick={onRetry}>
        Retry
      </s-button>
    </s-banner>
  );
}

export function StaleRangeBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <s-banner tone="critical" heading="That range couldn’t be loaded">
      The numbers on the page are from the previous range
      <s-button slot="secondary-actions" onClick={onRetry}>
        Retry
      </s-button>
    </s-banner>
  );
}

export function BreakdownFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <s-banner tone="critical" heading="Breakdown couldn’t be loaded">
      The totals above are ready. Try the breakdown again.
      <s-button slot="secondary-actions" onClick={onRetry}>
        Retry
      </s-button>
    </s-banner>
  );
}

export function EmptyRange({ range, onShowWiderRange }: { range: ReportRange; onShowWiderRange: () => void }) {
  const canOfferLonger = canOfferLongerRange(range);
  return (
    <s-section accessibilityLabel="Empty range">
      <s-empty-state heading={emptyRangeHeading(range)}>
        <s-icon slot="graphic" type="calendar" />
        <s-text slot="subheading">{canOfferLonger ? "Try a longer range" : "Try a different range"}</s-text>
        {canOfferLonger && (
          <s-button slot="primary-action" variant="primary" onClick={onShowWiderRange}>
            Show the last 90 days
          </s-button>
        )}
      </s-empty-state>
    </s-section>
  );
}

export function FooterHelp({ learnMoreHref }: { learnMoreHref: string }) {
  return (
    <s-stack alignItems="center" paddingBlock="large">
      <s-text color="subdued">
        Learn more about{" "}
        <s-link href={learnMoreHref}>price list reports</s-link>
      </s-text>
    </s-stack>
  );
}
