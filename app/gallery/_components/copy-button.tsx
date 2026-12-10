"use client";

import { useEffect, useRef, useState } from "react";

type CopyStatus = "idle" | "copied" | "failed";

const STATUS_RESET_MS = 1800;

export function CopyButton({
  label,
  text,
  variant = "secondary",
}: {
  label: string;
  text: string;
  variant?: "primary" | "secondary";
}) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setStatus("idle"), STATUS_RESET_MS);
  }

  const message = status === "copied" ? "Copied" : status === "failed" ? "Couldn’t copy" : "";

  return (
    <>
      <s-button variant={variant} onClick={copy}>
        {message || label}
      </s-button>
      <span role="status" className="sr-only">
        {message}
      </span>
    </>
  );
}
