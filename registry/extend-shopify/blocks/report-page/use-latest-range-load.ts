"use client";

import { useEffect, useRef, useState } from "react";

import { toRangeKey, type ReportRange } from "./report-range";

export type LatestRangeLoad<T> = {
  /** The newest range that has landed. An older range that arrives later does not replace it. */
  value: T | undefined;
  isLoading: boolean;
  error: Error | null;
  retry: () => void;
};

export type LatestRangeLoadOptions<T> = {
  /** The report for `range` on the first render. The hook does not load again until the range changes or retry runs. */
  initialValue?: T;
};

/**
 * Loads `range` and ignores a response whose range is no longer the one on screen.
 * A slow answer for an older range cannot replace a newer one. The page stays presentational,
 * the same way the detail page does, and the app uses this hook for the request.
 */
export function useLatestRangeLoad<T>(
  range: ReportRange,
  load: (range: ReportRange) => Promise<T>,
  options?: LatestRangeLoadOptions<T>,
): LatestRangeLoad<T> {
  const loadRef = useRef(load);
  const rangeRef = useRef(range);
  loadRef.current = load;
  rangeRef.current = range;

  const rangeKey = toRangeKey(range);
  const [value, setValue] = useState<T | undefined>(options?.initialValue);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const skipInitialLoad = useRef(options?.initialValue !== undefined);

  useEffect(() => {
    if (skipInitialLoad.current) {
      skipInitialLoad.current = false;
      return;
    }

    let isCurrent = true;
    setIsLoading(true);
    setError(null);
    loadRef.current(rangeRef.current).then(
      (next) => {
        if (!isCurrent) return;
        setValue(next);
        setIsLoading(false);
      },
      (reason: unknown) => {
        if (!isCurrent) return;
        setError(reason instanceof Error ? reason : new Error("report request failed"));
        setIsLoading(false);
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [rangeKey, attempt]);

  return { value, isLoading, error, retry: () => setAttempt((current) => current + 1) };
}
