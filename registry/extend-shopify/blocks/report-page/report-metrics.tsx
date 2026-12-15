import { describeMetricChange, formatMetricValue, type ReportMetric } from "./metric-change";

function ChangeBadge({ metric }: { metric: ReportMetric }) {
  const change = describeMetricChange(metric);
  if (!change) return null;
  if (!change.icon) return <s-badge tone={change.tone}>{change.text}</s-badge>;
  return (
    <s-badge tone={change.tone} icon={change.icon}>
      {change.text}
    </s-badge>
  );
}

export function MetricCards({ metrics }: { metrics: ReportMetric[] }) {
  return (
    <s-grid gap="base" gridTemplateColumns="repeat(auto-fit, minmax(12rem, 1fr))">
      {metrics.map((metric) => (
        <s-section key={metric.id} heading={metric.label}>
          <s-stack direction="inline" gap="small" alignItems="center">
            <s-number fontWeight="bold">{formatMetricValue(metric)}</s-number>
            <ChangeBadge metric={metric} />
          </s-stack>
        </s-section>
      ))}
    </s-grid>
  );
}
