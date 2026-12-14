"use client";

import { useEffect, useRef, type RefObject } from "react";

import { type Attention, type HomeCallout, type HomeMetric, type MetricTrend, type RecentRecord } from "./home-page-model";

// Two metrics with a divider between them. One column once the section is narrow, from the metrics card example.
const METRICS_COLUMNS = "@container home-metrics (inline-size <= 400px) 1fr, 1fr auto 1fr";

function TrendBadge({ trend }: { trend: MetricTrend }) {
  const isUp = trend.direction === "up";
  return (
    <s-badge tone={isUp ? "success" : "caution"} icon={isUp ? "arrow-up" : "arrow-down"}>
      {trend.label}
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
          {metric.trend && <TrendBadge trend={metric.trend} />}
        </s-stack>
      </s-grid>
    </s-clickable>
  );
}

// The container name has to be on the element's style. The property alone never becomes a CSS container, so the grid query always takes the wide columns.
function useMetricsContainer(
  containerRef: RefObject<HTMLElementTagNameMap["s-query-container"] | null>,
  gridRef: RefObject<HTMLElementTagNameMap["s-grid"] | null>,
): void {
  useEffect(() => {
    let isCancelled = false;
    customElements.whenDefined("s-grid").then(() => {
      const container = containerRef.current;
      const grid = gridRef.current;
      if (isCancelled || !container || !grid) return;
      container.style.containerType = "inline-size";
      container.style.containerName = "home-metrics";
      grid.gridTemplateColumns = METRICS_COLUMNS;
    });
    return () => {
      isCancelled = true;
    };
  }, [containerRef, gridRef]);
}

// No visible heading: the homepage template requires an accessibilityLabel on this section.
export function MetricsSection({
  metrics,
  onRetryMetric,
}: {
  metrics: readonly HomeMetric[];
  onRetryMetric: (metricId: string) => void;
}) {
  const containerRef = useRef<HTMLElementTagNameMap["s-query-container"]>(null);
  const gridRef = useRef<HTMLElementTagNameMap["s-grid"]>(null);
  useMetricsContainer(containerRef, gridRef);
  return (
    <s-section accessibilityLabel="Price lists this week">
      <s-query-container ref={containerRef}>
        <s-grid ref={gridRef} gridTemplateColumns={METRICS_COLUMNS} gap="small">
          {metrics.flatMap((metric, index) => {
            const card = <MetricCard key={metric.id} metric={metric} onRetry={() => onRetryMetric(metric.id)} />;
            if (index === 0) return [card];
            return [<s-divider key={`${metric.id}-rule`} direction="block" />, card];
          })}
        </s-grid>
      </s-query-container>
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

export function CalloutCard({ callout, onDismiss }: { callout: HomeCallout; onDismiss: () => void }) {
  return (
    <s-section heading={callout.heading}>
      <s-button
        slot="secondary-actions"
        variant="tertiary"
        tone="neutral"
        icon="x"
        accessibilityLabel={callout.dismissLabel}
        onClick={() => {
          onDismiss();
          // Polaris handles a slotted button, and the preview stand-in hides shopify from that read.
          const message = callout.dismissToast;
          queueMicrotask(() => {
            shopify.toast.show(message);
          });
        }}
      />
      <s-text>{callout.body}</s-text>
      <s-button slot="primary-action" variant="primary" href={callout.actionHref}>
        {callout.actionLabel}
      </s-button>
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

function RecentRecordsEmpty({ createHref }: { createHref: string }) {
  return (
    <s-empty-state heading="No price lists yet">
      <s-text slot="subheading">Create a price list to see it here</s-text>
      <s-button slot="primary-action" variant="primary" href={createHref}>
        Create price list
      </s-button>
    </s-empty-state>
  );
}

export function RecentRecordsSection({ records, createHref }: { records: readonly RecentRecord[]; createHref: string }) {
  if (records.length === 0) {
    return (
      <s-section heading="Recent price lists">
        <RecentRecordsEmpty createHref={createHref} />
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
