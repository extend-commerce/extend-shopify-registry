"use client";

import {
  describeMetricsLabel,
  describeMetricsPeriod,
  describeTrendTone,
  type Attention,
  type HomeCallout,
  type HomeMetric,
  type RecentRecord,
} from "./home-page-model";

// As many metrics per row as fit at this width, so they stack on a phone and sit side by side on a desktop.
const METRICS_COLUMNS = "repeat(auto-fit, minmax(12rem, 1fr))";

function TrendBadge({ metric }: { metric: HomeMetric }) {
  if (!metric.trend) return null;
  return (
    <s-badge
      tone={describeTrendTone(metric.trend.direction, metric.goodDirection)}
      icon={metric.trend.direction === "up" ? "arrow-up" : "arrow-down"}
    >
      {metric.trend.label}
    </s-badge>
  );
}

function FailedMetric({ metric, onRetry }: { metric: HomeMetric; onRetry: () => void }) {
  return (
    <s-grid gap="small-300" paddingBlock="small-400" paddingInline="small-100">
      <s-heading>{metric.label}</s-heading>
      <s-stack direction="inline" gap="small-200" alignItems="center">
        <s-text tone="critical">Couldn’t load</s-text>
        <s-button onClick={onRetry}>Retry</s-button>
      </s-stack>
    </s-grid>
  );
}

function MetricCard({ metric, onRetry }: { metric: HomeMetric; onRetry: () => void }) {
  if (metric.hasFailed) return <FailedMetric metric={metric} onRetry={onRetry} />;
  return (
    <s-clickable href={metric.href} paddingBlock="small-400" paddingInline="small-100" borderRadius="base">
      <s-grid gap="small-300">
        <s-heading>{metric.label}</s-heading>
        <s-stack direction="inline" gap="small-200" alignItems="center">
          <s-number fontWeight="bold">{metric.value}</s-number>
          <TrendBadge metric={metric} />
        </s-stack>
      </s-grid>
    </s-clickable>
  );
}

function MetricsFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <s-stack direction="inline" gap="small-200" alignItems="center">
      <s-text tone="critical">Metrics couldn’t be loaded</s-text>
      <s-button onClick={onRetry}>Retry</s-button>
    </s-stack>
  );
}

// No visible heading: the homepage template requires an accessibilityLabel on this section.
export function MetricsSection({
  metrics,
  metricsPeriod,
  hasMetricsFailed,
  onRetryMetrics,
  onRetryMetric,
}: {
  metrics: readonly HomeMetric[];
  metricsPeriod: string;
  hasMetricsFailed: boolean;
  onRetryMetrics: () => void;
  onRetryMetric: (metricId: string) => void;
}) {
  const period = hasMetricsFailed ? null : describeMetricsPeriod(metrics, metricsPeriod);
  return (
    <s-section accessibilityLabel={describeMetricsLabel(period)}>
      {hasMetricsFailed ? (
        <MetricsFailed onRetry={onRetryMetrics} />
      ) : (
        <s-stack gap="small-200">
          {period && <s-text color="subdued">{period}</s-text>}
          <s-grid gridTemplateColumns={METRICS_COLUMNS} gap="small">
            {metrics.map((metric) => (
              <MetricCard key={metric.id} metric={metric} onRetry={() => onRetryMetric(metric.id)} />
            ))}
          </s-grid>
        </s-stack>
      )}
    </s-section>
  );
}

export function AttentionBanner({ attention, onDismiss }: { attention: Attention; onDismiss: () => void }) {
  return (
    <s-banner tone="warning" heading={attention.heading} dismissible onDismiss={onDismiss}>
      {attention.body}
      <s-button slot="secondary-actions" variant="secondary" href={attention.actionHref}>
        {attention.actionLabel}
      </s-button>
    </s-banner>
  );
}

// Polaris draws only a primary button in the primary-action slot, so the secondary callout button sits in secondary-actions.
export function CalloutCard({ callout, onDismiss }: { callout: HomeCallout; onDismiss: () => void }) {
  return (
    <s-section heading={callout.heading}>
      <s-button slot="secondary-actions" variant="secondary" href={callout.actionHref}>
        {callout.actionLabel}
      </s-button>
      <s-button
        slot="secondary-actions"
        variant="tertiary"
        tone="neutral"
        icon="x"
        accessibilityLabel={callout.dismissLabel}
        onClick={() => {
          onDismiss();
          shopify.toast.show(callout.dismissToast);
        }}
      />
      <s-text>{callout.body}</s-text>
    </s-section>
  );
}

function RecordRow({ record, isFirst }: { record: RecentRecord; isFirst: boolean }) {
  return (
    <>
      {!isFirst && <s-divider />}
      <s-clickable href={record.href} padding="base">
        <s-stack gap="small-200">
          <s-heading>{record.title}</s-heading>
          <s-text color="subdued">{record.detail}</s-text>
        </s-stack>
      </s-clickable>
    </>
  );
}

// While the setup guide is open its current step already says how to start, so the empty list is text only. Polaris draws anything in the primary-action slot as primary, so the secondary button uses secondary-actions.
function RecentRecordsEmpty({ createHref, isGuideOpen }: { createHref: string; isGuideOpen: boolean }) {
  return (
    <s-empty-state heading="No price lists yet">
      <s-text slot="subheading">Create a price list to see it here</s-text>
      {!isGuideOpen && (
        <s-button slot="secondary-actions" variant="secondary" href={createHref}>
          Create price list
        </s-button>
      )}
    </s-empty-state>
  );
}

export function RecentRecordsSection({
  records,
  createHref,
  isGuideOpen,
}: {
  records: readonly RecentRecord[];
  createHref: string;
  isGuideOpen: boolean;
}) {
  if (records.length === 0) {
    return (
      <s-section heading="Recent price lists">
        <RecentRecordsEmpty createHref={createHref} isGuideOpen={isGuideOpen} />
      </s-section>
    );
  }
  return (
    <s-section heading="Recent price lists" padding="none">
      {records.map((record, index) => (
        <RecordRow key={record.id} record={record} isFirst={index === 0} />
      ))}
    </s-section>
  );
}

export function FooterHelp({ learnMoreHref }: { learnMoreHref: string }) {
  return (
    <s-stack alignItems="center" paddingBlock="large">
      <s-text color="subdued">
        Learn more about{" "}
        <s-link href={learnMoreHref} target="_blank">
          price lists
        </s-link>
      </s-text>
    </s-stack>
  );
}
