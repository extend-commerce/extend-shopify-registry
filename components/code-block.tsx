"use client";

import * as React from "react";

const COPIED_RESET_MS = 1500;
const OVERFLOW_CLASS = { scroll: "overflow-x-auto", wrap: "whitespace-pre-wrap" };

export function CodeBlock({
  code,
  lang = "bash",
  overflow = "scroll",
}: {
  code: string;
  lang?: string;
  /** Commands scroll sideways, so a copied line reads as one line. A sentence wraps, so all of it can be read. */
  overflow?: "scroll" | "wrap";
}) {
  const [copied, setCopied] = React.useState(false);

  return (
    <div className="flex items-start gap-2 rounded-(--es-input-radius) border border-(color:--es-border) bg-(--es-surface-secondary) p-2">
      <pre className={`min-w-0 flex-1 self-center p-1 text-[0.75rem] leading-4 text-(color:--es-text) ${OVERFLOW_CLASS[overflow]}`}>
        <code data-lang={lang}>{code}</code>
      </pre>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), COPIED_RESET_MS);
        }}
        className="shrink-0 cursor-pointer rounded-md bg-(--es-button-bg-fill) px-2 py-1 text-[0.75rem] text-(color:--es-text) outline-offset-2 focus-visible:outline-2 focus-visible:outline-(--es-border-focus) fine-hover:bg-(--es-button-bg-fill-hover)"
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
