// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildRowErrorsCsv, MAX_IMPORT_FILE_BYTES, type ImportJob, type ImportRowError } from "./import-job";
import { ImportPage, type ImportPageProps } from "./import-page";
import { CLOSING_DOES_NOT_STOP_IMPORT, WRONG_TYPE_MESSAGE } from "./import-page-states";

const FILE_NAME = "wholesale-prices.csv";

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

function renderPage(job: ImportJob, props: Partial<ImportPageProps> = {}): ImportPageProps {
  const pageProps: ImportPageProps = {
    job,
    backHref: "/price-lists",
    onFileAccepted: vi.fn(),
    onFileRejected: vi.fn(),
    onStart: vi.fn(),
    onCancel: vi.fn(),
    onTryAgain: vi.fn(),
    onCheckProgress: vi.fn(),
    onDownloadRowErrors: vi.fn(),
    onDownloadSample: vi.fn(),
    ...props,
  };
  act(() => {
    root.render(<ImportPage {...pageProps} />);
  });
  return pageProps;
}

function button(name: string): HTMLElement | undefined {
  return [...container.querySelectorAll("s-button")].find((element) => element.textContent === name);
}

function textIncludes(fragment: string): boolean {
  return container.innerHTML.includes(fragment);
}

function rowErrors(count: number): ImportRowError[] {
  return Array.from({ length: count }, (_, index) => ({
    rowNumber: index + 1,
    problem: index === 0 ? "=1+1" : `Problem ${index + 1}`,
    fix: "Use a whole number from 0 to 100",
  }));
}

function dropZone(): Element {
  const zone = container.querySelector("s-drop-zone");
  if (!zone) throw new Error("No drop zone");
  return zone;
}

describe("ImportPage states", () => {
  it("shows the empty state and no start action when no file is chosen", () => {
    renderPage({ phase: "empty" });

    expect(textIncludes("No price list file yet")).toBe(true);
    expect(textIncludes("Choose a CSV to import your price lists")).toBe(true);
    expect(button("Start import")).toBeUndefined();
    expect(button("Cancel import")).toBeUndefined();
    expect(dropZone().getAttribute("accept")).toBe(".csv,text/csv");
  });

  it("shows a type error, and a size error that names the limit", () => {
    renderPage({ phase: "rejected", reason: "wrong-type", fileName: "prices.pdf" });
    expect(Reflect.get(dropZone(), "error") ?? dropZone().getAttribute("error")).toBe(WRONG_TYPE_MESSAGE);

    renderPage({ phase: "rejected", reason: "too-large", fileName: FILE_NAME });
    expect(String(Reflect.get(dropZone(), "error") ?? dropZone().getAttribute("error"))).toContain("15 megabytes");
    expect(button("Start import")).toBeUndefined();
  });

  it("offers Start import only once a file is accepted", () => {
    const props = renderPage({ phase: "ready", fileName: FILE_NAME });

    expect(textIncludes(FILE_NAME)).toBe(true);
    act(() => button("Start import")?.click());
    expect(props.onStart).toHaveBeenCalledOnce();
  });

  it("asks the merchant to stay during upload, and says leaving does not stop a running import", () => {
    renderPage({ phase: "uploading", fileName: FILE_NAME });

    expect(textIncludes("Uploading price list CSV")).toBe(true);
    expect(textIncludes("Stay on this page until the upload finishes")).toBe(true);
    expect(container.querySelector("s-progress")).toBeNull();
    expect(button("Cancel import")).toBeDefined();

    renderPage({ phase: "running", fileName: FILE_NAME, done: null, total: null });
    expect(textIncludes("Importing price lists")).toBe(true);
    expect(textIncludes(CLOSING_DOES_NOT_STOP_IMPORT)).toBe(true);
    expect(container.querySelector("s-progress")).toBeNull();
    expect(container.textContent).not.toContain("failed");
  });

  it("shows a determinate bar and the row counts when the total is known", () => {
    renderPage({ phase: "running", fileName: FILE_NAME, done: 40, total: 200 });

    expect(textIncludes("40 of 200 price lists")).toBe(true);
    expect(container.querySelector("s-progress")?.getAttribute("accessibilitylabel") ?? container.querySelector("s-progress")?.getAttribute("accessibilityLabel")).toBe(
      "Importing price lists",
    );
    expect(textIncludes(CLOSING_DOES_NOT_STOP_IMPORT)).toBe(true);
    expect(container.querySelector("s-spinner")).toBeNull();
  });

  it("shows the imported count when every row was imported, with no error table", () => {
    renderPage({ phase: "finished", fileName: FILE_NAME, importedCount: 200, rowErrors: [] });

    expect(textIncludes("200 price lists imported")).toBe(true);
    expect(container.querySelector("s-banner")).toBeNull();
    expect(container.querySelector("s-table")).toBeNull();
  });

  it("pages every failed row and downloads them as a CSV", () => {
    const errors = rowErrors(25);
    const onDownloadRowErrors = vi.fn();
    renderPage({ phase: "finished", fileName: FILE_NAME, importedCount: 160, rowErrors: errors }, { onDownloadRowErrors });

    expect(textIncludes("160 price lists imported")).toBe(true);
    expect(textIncludes("25 rows need a fix. Nothing was imported for those rows.")).toBe(true);
    expect(container.querySelectorAll("s-table-body s-table-row")).toHaveLength(10);
    expect(textIncludes("Problem 11")).toBe(false);

    act(() => container.querySelector("s-table")?.dispatchEvent(new Event("nextpage")));

    expect(textIncludes("Problem 11")).toBe(true);
    expect(container.querySelectorAll("s-table-body s-table-row")).toHaveLength(10);

    act(() => button("Download row errors")?.click());
    expect(onDownloadRowErrors).toHaveBeenCalledWith(buildRowErrorsCsv(errors));
    expect(String(onDownloadRowErrors.mock.calls[0]?.[0])).toContain(`"'=1+1"`);
  });

  it("says nothing was imported when every row failed, and says the job failed only when the job failed", () => {
    renderPage({ phase: "finished", fileName: FILE_NAME, importedCount: 0, rowErrors: rowErrors(3) });
    expect(textIncludes("No price lists imported")).toBe(true);
    expect(textIncludes("Nothing was imported.")).toBe(true);
    expect(container.textContent).not.toContain("couldn’t be imported");

    const props = renderPage({ phase: "failed", fileName: FILE_NAME });
    expect(textIncludes("Price lists couldn’t be imported")).toBe(true);
    expect(container.querySelector("s-table")).toBeNull();
    act(() => button("Try again")?.click());
    expect(props.onTryAgain).toHaveBeenCalledOnce();
  });

  it("says progress can’t be shown, and does not say the import failed", () => {
    const props = renderPage({ phase: "progress-unavailable", fileName: FILE_NAME });

    expect(textIncludes("Import progress can’t be shown")).toBe(true);
    expect(textIncludes("The import is still running")).toBe(true);
    expect(container.textContent).not.toContain("couldn’t be imported");
    expect(container.textContent).not.toContain("failed");
    act(() => button("Check progress")?.click());
    expect(props.onCheckProgress).toHaveBeenCalledOnce();
  });

  it("does not cancel the job when the page closes", () => {
    const onCancel = vi.fn();
    const host = document.createElement("div");
    const localRoot = createRoot(host);
    act(() => {
      localRoot.render(
        <ImportPage
          job={{ phase: "running", fileName: FILE_NAME, done: 40, total: 200 }}
          backHref="/price-lists"
          onFileAccepted={vi.fn()}
          onFileRejected={vi.fn()}
          onStart={vi.fn()}
          onCancel={onCancel}
          onTryAgain={vi.fn()}
          onCheckProgress={vi.fn()}
          onDownloadRowErrors={vi.fn()}
          onDownloadSample={vi.fn()}
        />,
      );
    });

    act(() => localRoot.unmount());

    expect(onCancel).not.toHaveBeenCalled();
  });
});

describe("ImportPage file choice", () => {
  it("accepts a csv from the drop zone and rejects the wrong type, a large file, and a rejected drop", () => {
    const props = renderPage({ phase: "empty" });
    const zone = dropZone();
    const csv = new File(["name"], FILE_NAME, { type: "text/csv" });
    Object.defineProperty(zone, "files", { configurable: true, value: [csv] });
    act(() => zone.dispatchEvent(new Event("change")));
    expect(props.onFileAccepted).toHaveBeenCalledWith(csv);

    const pdf = new File(["x"], "prices.pdf", { type: "application/pdf" });
    Object.defineProperty(zone, "files", { configurable: true, value: [pdf] });
    act(() => zone.dispatchEvent(new Event("change")));
    expect(props.onFileRejected).toHaveBeenCalledWith("wrong-type", "prices.pdf");

    const huge = new File(["x"], FILE_NAME, { type: "text/csv" });
    Object.defineProperty(huge, "size", { value: MAX_IMPORT_FILE_BYTES + 1 });
    Object.defineProperty(zone, "files", { configurable: true, value: [huge] });
    act(() => zone.dispatchEvent(new Event("change")));
    expect(props.onFileRejected).toHaveBeenCalledWith("too-large", FILE_NAME);

    act(() => zone.dispatchEvent(new Event("droprejected")));
    expect(props.onFileRejected).toHaveBeenCalledWith("wrong-type", "");
  });
});
