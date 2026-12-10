"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

type Option = { key: string; label: string };

type PrototypeSwitcherProps = {
  variants: Option[];
  currentVariant: string;
  states: Option[];
  currentState: string;
};

function isTypingTarget(event: KeyboardEvent): boolean {
  return event.composedPath().some((target) => {
    if (!(target instanceof HTMLElement)) return false;
    return (
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
      target.isContentEditable
    );
  });
}

function nextKey(options: Option[], currentKey: string, step: 1 | -1): string {
  const index = options.findIndex((option) => option.key === currentKey);
  return options[(index + step + options.length) % options.length].key;
}

const arrowButtonClass =
  "inline-flex size-8 items-center justify-center rounded-full text-(--es-text-brand-on-fill) transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.19,0.91,0.38,1)] hover:bg-(--es-fill-brand-hover) active:scale-[0.97] active:bg-(--es-fill-brand-active) motion-reduce:active:scale-100";

export function PrototypeSwitcher({
  variants,
  currentVariant,
  states,
  currentState,
}: PrototypeSwitcherProps) {
  const pathname = usePathname();

  const setParam = React.useCallback(
    (name: string, value: string) => {
      // Read the live URL so two quick key presses both land.
      const params = new URLSearchParams(window.location.search);
      params.set(name, value);
      // Next syncs native history calls into useSearchParams, and they apply at once.
      window.history.replaceState(null, "", `${pathname}?${params.toString()}`);
    },
    [pathname],
  );

  React.useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event)) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const step = event.key === "ArrowRight" ? 1 : -1;
        setParam("variant", nextKey(variants, currentVariant, step));
      } else if (event.key === "[" || event.key === "]") {
        const step = event.key === "]" ? 1 : -1;
        setParam("state", nextKey(states, currentState, step));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentState, currentVariant, setParam, states, variants]);

  if (process.env.NODE_ENV === "production") return null;

  const variantLabel = variants.find((variant) => variant.key === currentVariant)?.label;

  return (
    <div
      role="toolbar"
      aria-label="Prototype controls"
      className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-(--es-fill-brand) px-2 py-1.5 text-(--es-text-brand-on-fill) shadow-(--es-shadow-popover)"
    >
      <button
        type="button"
        aria-label="Previous variant"
        className={arrowButtonClass}
        onClick={() => setParam("variant", nextKey(variants, currentVariant, -1))}
      >
        &larr;
      </button>
      <span className="min-w-52 text-center font-(--es-font-weight-medium)">
        {currentVariant} ({variantLabel})
      </span>
      <button
        type="button"
        aria-label="Next variant"
        className={arrowButtonClass}
        onClick={() => setParam("variant", nextKey(variants, currentVariant, 1))}
      >
        &rarr;
      </button>
      <span aria-hidden className="mx-2 h-5 w-px bg-(--es-text-brand-on-fill-disabled)" />
      <button
        type="button"
        aria-label="Previous state"
        className={arrowButtonClass}
        onClick={() => setParam("state", nextKey(states, currentState, -1))}
      >
        [
      </button>
      <select
        aria-label="State"
        value={currentState}
        onChange={(event) => {
          setParam("state", event.target.value);
          event.target.blur();
        }}
        className="rounded-md bg-transparent px-1 py-1 font-(--es-font-weight-medium) text-(--es-text-brand-on-fill) outline-none focus-visible:ring-2 focus-visible:ring-(--es-border-focus)"
      >
        {states.map((state) => (
          <option key={state.key} value={state.key} className="text-(--es-text)">
            {state.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        aria-label="Next state"
        className={arrowButtonClass}
        onClick={() => setParam("state", nextKey(states, currentState, 1))}
      >
        ]
      </button>
    </div>
  );
}
