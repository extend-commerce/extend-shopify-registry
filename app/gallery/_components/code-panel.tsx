"use client";

import { Tabs } from "@base-ui/react/tabs";
import { useState } from "react";

import { CopyButton } from "./copy-button";

export type CodePanelFile = {
  target: string;
  content: string;
  /** Set for files of an optional part, so the tab says so. */
  partTitle?: string;
  /** Said next to the path: for a POS file, the extension target it runs on. */
  description?: string;
};

function getFileName(target: string): string {
  return target.slice(target.lastIndexOf("/") + 1);
}

export function CodePanel({ files }: { files: CodePanelFile[] }) {
  const [activeTarget, setActiveTarget] = useState(files[0].target);
  const activeFile = files.find((file) => file.target === activeTarget) ?? files[0];

  return (
    <Tabs.Root value={activeFile.target} onValueChange={setActiveTarget} className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <Tabs.List
          aria-label="Files"
          className="flex min-w-0 flex-wrap gap-1"
        >
          {files.map((file) => (
            <Tabs.Tab
              key={file.target}
              value={file.target}
              className="cursor-pointer rounded-md px-2 py-1 text-(color:--es-text-secondary) transition-[background-color] duration-150 ease-[cubic-bezier(.19,.91,.38,1)] outline-offset-1 focus-visible:outline-2 focus-visible:outline-(--es-border-focus) fine-hover:bg-(--es-surface-tertiary) data-[active]:bg-(--es-surface-tertiary) data-[active]:text-(color:--es-text)"
            >
              {getFileName(file.target)}
              {file.partTitle ? <span className="text-(color:--es-text-secondary)"> ({file.partTitle})</span> : null}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <div className="shrink-0">
          <CopyButton label="Copy code" text={activeFile.content} />
        </div>
      </div>
      {files.map((file) => (
        <Tabs.Panel key={file.target} value={file.target}>
          <p className="mb-2 text-(color:--es-text-secondary)">
            {file.target}
            {file.description ? <span className="ml-3 font-(--es-font-weight-medium) text-(color:--es-text)">{file.description}</span> : null}
          </p>
          <pre
            tabIndex={0}
            className="max-h-[32rem] overflow-auto rounded-(--es-input-radius) bg-(--es-surface-secondary) p-3 text-[length:var(--es-font-size-small)] leading-4 text-(color:--es-text) outline-offset-1 focus-visible:outline-2 focus-visible:outline-(--es-border-focus)"
          >
            <code>{file.content}</code>
          </pre>
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
