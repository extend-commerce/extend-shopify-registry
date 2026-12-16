"use client";

// A client component on purpose. React 19.2, which Next 15 bundles, fails hydration when a server-rendered element's
// children arrive late: the retry compares the element with its own first child. Plain props avoid that. Next 16 has the fix.

import { CodePanel, type CodePanelFile } from "./code-panel";
import { CopyButton } from "./copy-button";

export function CodeSection({ files, agentPrompt }: { files: CodePanelFile[]; agentPrompt: string }) {
  return (
    <section aria-label="Code" className="flex flex-col gap-3 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[0.9375rem] font-(--es-font-weight-bold)">Code</h2>
        <CopyButton label="Copy prompt for your agent" text={agentPrompt} />
      </div>
      <CodePanel files={files} />
    </section>
  );
}
