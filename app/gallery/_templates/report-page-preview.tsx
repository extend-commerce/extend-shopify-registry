"use client";

import { useCallback, useState } from "react";

import { ReportPage } from "@/registry/extend-shopify/blocks/report-page/report-page";
import { useLatestRangeLoad } from "@/registry/extend-shopify/blocks/report-page/use-latest-range-load";
import { getSampleReport } from "@/registry/extend-shopify/blocks/report-page/price-list-report";
import { type ReportRange } from "@/registry/extend-shopify/blocks/report-page/report-range";

import { type PreviewSelection } from "./preview-definitions";
import { getReportForRange, getReportPageScene, type ReportPageScene } from "./report-page-sample-data";

const LEARN_MORE_URL = "https://help.shopify.com";
const LOAD_DELAY_MS = 400;

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function FrozenReport({ scene }: { scene: ReportPageScene }) {
  const [range, setRange] = useState(scene.range);
  const [report, setReport] = useState(scene.report);
  const [isLoading, setIsLoading] = useState(scene.isLoading);
  const [hasFailed, setHasFailed] = useState(scene.hasFailed);

  async function retry(): Promise<void> {
    setIsLoading(true);
    setHasFailed(false);
    await wait(LOAD_DELAY_MS);
    setReport(getSampleReport());
    setIsLoading(false);
  }

  return (
    <ReportPage
      range={range}
      onRangeChange={setRange}
      report={report}
      isLoading={isLoading}
      hasFailed={hasFailed}
      onRetry={retry}
      onExport={() => undefined}
      backHref="#"
      learnMoreHref={LEARN_MORE_URL}
    />
  );
}

function LiveReport() {
  const [range, setRange] = useState<ReportRange>({ preset: "30" });
  const load = useCallback((next: ReportRange) => wait(LOAD_DELAY_MS).then(() => getReportForRange(next)), []);
  const result = useLatestRangeLoad(range, load, { initialValue: getSampleReport() });

  return (
    <ReportPage
      range={range}
      onRangeChange={setRange}
      report={result.value ?? null}
      isLoading={result.isLoading}
      hasFailed={result.error !== null}
      onRetry={result.retry}
      onExport={() => undefined}
      backHref="#"
      learnMoreHref={LEARN_MORE_URL}
    />
  );
}

export function ReportPagePreview({ selection }: { selection: PreviewSelection }) {
  if (selection.state === "data") return <LiveReport />;
  return <FrozenReport scene={getReportPageScene(selection.state)} />;
}
