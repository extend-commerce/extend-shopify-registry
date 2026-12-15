// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getSampleReport } from "./price-list-report";
import { ReportPage } from "./report-page";
import { type PriceListReport } from "./report-model";
import { type ReportRange } from "./report-range";
import { useLatestRangeLoad } from "./use-latest-range-load";

type Deferred = { promise: Promise<PriceListReport>; resolve: (report: PriceListReport) => void; reject: (reason: Error) => void };

function defer(): Deferred {
  let resolve: Deferred["resolve"] = () => {};
  let reject: Deferred["reject"] = () => {};
  const promise = new Promise<PriceListReport>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

// The app's own wiring: the hook's answer goes straight into the page props.
function ReportScreen({ range, load }: { range: ReportRange; load: (range: ReportRange) => Promise<PriceListReport> }) {
  const result = useLatestRangeLoad(range, load);
  return (
    <ReportPage
      range={range}
      onRangeChange={() => undefined}
      report={result.value}
      isLoading={result.isLoading}
      hasFailed={result.error !== null}
      onRetry={result.retry}
      onExport={() => undefined}
      backHref="/home"
    />
  );
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("the report page with useLatestRangeLoad", () => {
  it("shows the loading state on the very first render, never a failure", () => {
    const html = renderToString(<ReportScreen range={{ preset: "30" }} load={() => new Promise(() => undefined)} />);

    expect(html).toContain("Loading report");
    expect(html).not.toContain("Report couldn’t be loaded");
  });

  it("shows loading while the first request is out, then the report when it lands", async () => {
    const first = defer();
    act(() => {
      root.render(<ReportScreen range={{ preset: "30" }} load={() => first.promise} />);
    });

    expect(container.textContent).toContain("Loading report");
    expect(container.textContent).not.toContain("Report couldn’t be loaded");

    await act(async () => {
      first.resolve(getSampleReport());
      await first.promise;
    });

    expect(container.textContent).not.toContain("Loading report");
    expect(container.textContent).toContain("Standard wholesale");
  });

  it("shows the failure only after the first request failed, and Retry asks again", async () => {
    const first = defer();
    const second = defer();
    const load = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    act(() => {
      root.render(<ReportScreen range={{ preset: "30" }} load={load} />);
    });
    await act(async () => {
      first.reject(new Error("offline"));
      await first.promise.catch(() => undefined);
    });

    expect(container.textContent).not.toContain("Loading report");
    expect(container.querySelector("s-banner")?.getAttribute("heading")).toBe("Report couldn’t be loaded");

    const retry = [...container.querySelectorAll("s-button")].find((button) => button.textContent === "Retry");
    act(() => {
      retry?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(load).toHaveBeenCalledTimes(2);
    expect(container.textContent).toContain("Loading report");
    expect(container.querySelector("s-banner")).toBeNull();
  });
});
