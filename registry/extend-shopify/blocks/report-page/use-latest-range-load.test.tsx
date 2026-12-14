// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useLatestRangeLoad } from "./use-latest-range-load";
import { type ReportRange } from "./report-range";

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
};

function defer<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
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

function Probe({
  range,
  load,
  initialValue,
}: {
  range: ReportRange;
  load: (range: ReportRange) => Promise<string>;
  initialValue?: string;
}) {
  const result = useLatestRangeLoad(range, load, initialValue === undefined ? undefined : { initialValue });
  return (
    <div data-loading={result.isLoading ? "yes" : "no"} data-error={result.error ? "yes" : "no"}>
      {result.value ?? ""}
    </div>
  );
}

function readProbe(): { text: string; isLoading: boolean; hasError: boolean } {
  const probe = container.firstElementChild;
  return {
    text: probe?.textContent ?? "",
    isLoading: probe?.getAttribute("data-loading") === "yes",
    hasError: probe?.getAttribute("data-error") === "yes",
  };
}

describe("useLatestRangeLoad", () => {
  it("keeps a slow answer for an older range from replacing a newer one", async () => {
    const older = defer<string>();
    const newer = defer<string>();
    const loads: ReportRange[] = [];
    const load = (range: ReportRange) => {
      loads.push(range);
      return loads.length === 1 ? older.promise : newer.promise;
    };

    act(() => {
      root.render(<Probe range={{ preset: "30" }} load={load} />);
    });
    act(() => {
      root.render(<Probe range={{ preset: "7" }} load={load} />);
    });

    await act(async () => {
      newer.resolve("seven");
      await newer.promise;
    });

    expect(readProbe().text).toBe("seven");

    await act(async () => {
      older.resolve("thirty");
      await older.promise;
    });

    expect(readProbe()).toEqual({ text: "seven", isLoading: false, hasError: false });
  });

  it("leaves the previous value in place when a newer range fails", async () => {
    const first = defer<string>();
    const second = defer<string>();
    let calls = 0;
    const load = () => {
      calls += 1;
      return calls === 1 ? first.promise : second.promise;
    };

    act(() => {
      root.render(<Probe range={{ preset: "30" }} load={load} />);
    });
    await act(async () => {
      first.resolve("thirty");
      await first.promise;
    });
    act(() => {
      root.render(<Probe range={{ preset: "7" }} load={load} />);
    });
    await act(async () => {
      second.reject(new Error("offline"));
      await second.promise.catch(() => undefined);
    });

    expect(readProbe()).toEqual({ text: "thirty", isLoading: false, hasError: true });
  });

  it("does not load on mount when the current range already has a value", () => {
    const load = () => Promise.resolve("loaded");

    act(() => {
      root.render(<Probe range={{ preset: "30" }} load={load} initialValue="ready" />);
    });

    expect(readProbe()).toEqual({ text: "ready", isLoading: false, hasError: false });
  });
});
