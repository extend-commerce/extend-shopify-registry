// @vitest-environment jsdom
import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  areValuesEqual,
  pickVisibleErrors,
  sortByDocumentOrder,
  useSaveBarForm,
  type SaveBarForm,
} from "./use-save-bar-form";

type Values = { name: string; isHidden: boolean; tags: string[] };

const SAVED: Values = { name: "Standard wholesale", isHidden: false, tags: ["a"] };

function validate(values: Values): Partial<Record<keyof Values, string>> {
  return values.name.trim() === "" ? { name: "Enter a name" } : {};
}

describe("areValuesEqual", () => {
  it("is true for values with the same content, including arrays", () => {
    expect(areValuesEqual(SAVED, { ...SAVED, tags: ["a"] })).toBe(true);
  });

  it("is false when one value differs, including a changed array", () => {
    expect(areValuesEqual(SAVED, { ...SAVED, name: "Other" })).toBe(false);
    expect(areValuesEqual(SAVED, { ...SAVED, tags: ["a", "b"] })).toBe(false);
  });
});

describe("pickVisibleErrors", () => {
  it("shows an error only for a field the merchant has left", () => {
    const errors = { name: "Enter a name", tags: "Pick one" };

    expect(pickVisibleErrors(errors, ["name"])).toEqual({ name: "Enter a name" });
    expect(pickVisibleErrors(errors, [])).toEqual({});
  });
});

describe("sortByDocumentOrder", () => {
  it("puts the element that comes first in the page first, whatever order they were given in", () => {
    const first = document.createElement("input");
    const second = document.createElement("input");
    document.body.append(first, second);

    expect(sortByDocumentOrder([second, first])).toEqual([first, second]);

    first.remove();
    second.remove();
  });
});

type SaveBarStub = { show: ReturnType<typeof vi.fn>; hide: ReturnType<typeof vi.fn> };

let saveBar: SaveBarStub;
let root: Root;
let container: HTMLElement;
let form: SaveBarForm<Values>;
let onSave: ReturnType<typeof vi.fn<(values: Values) => Promise<void>>>;

function Probe(): ReactElement {
  form = useSaveBarForm({ saveBarId: "test-bar", savedValues: SAVED, validate, onSave });
  return <div />;
}

// Two registered fields that can both be invalid. The name field comes first in the page.
function FieldsProbe(): ReactElement {
  form = useSaveBarForm({
    saveBarId: "test-bar",
    savedValues: { ...SAVED, name: "" },
    validate: (values) => ({ ...validate(values), ...(values.tags.length === 0 ? { tags: "Pick one" } : {}) }),
    onSave,
  });
  return (
    <div>
      <input data-testid="name" ref={form.registerField("name")} />
      <input data-testid="tags" ref={form.registerField("tags")} />
    </div>
  );
}

beforeEach(() => {
  saveBar = { show: vi.fn(() => Promise.resolve()), hide: vi.fn(() => Promise.resolve()) };
  vi.stubGlobal("shopify", { saveBar });
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  onSave = vi.fn<(values: Values) => Promise<void>>(() => Promise.resolve());
  container = document.createElement("div");
  root = createRoot(container);
  act(() => root.render(<Probe />));
});

afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

describe("useSaveBarForm", () => {
  it("keeps the save bar hidden until a value changes", () => {
    expect(saveBar.show).not.toHaveBeenCalled();

    act(() => form.setValue("name", "Europe wholesale"));

    expect(saveBar.show).toHaveBeenCalledWith("test-bar");
  });

  it("hides the save bar again when the value goes back to the saved one", () => {
    act(() => form.setValue("name", "Europe wholesale"));
    act(() => form.setValue("name", SAVED.name));

    expect(saveBar.hide).toHaveBeenLastCalledWith("test-bar");
  });

  it("shows no error before the merchant leaves the field, and shows it after", () => {
    act(() => form.setValue("name", ""));
    expect(form.errors).toEqual({});

    act(() => form.markTouched("name"));

    expect(form.errors).toEqual({ name: "Enter a name" });
  });

  it("saves the values and treats them as saved afterwards", async () => {
    act(() => form.setValue("name", "Europe wholesale"));

    await act(async () => form.save());

    expect(onSave).toHaveBeenCalledWith({ ...SAVED, name: "Europe wholesale" });
    expect(saveBar.hide).toHaveBeenLastCalledWith("test-bar");
  });

  it("does not save while a value is invalid, and shows every error", async () => {
    act(() => form.setValue("name", ""));

    await act(async () => form.save());

    expect(onSave).not.toHaveBeenCalled();
    expect(form.errors).toEqual({ name: "Enter a name" });
  });

  // The one hide call is the form opening clean. A failed save must not add another.
  it("keeps the save bar showing and reports the failure when the save fails", async () => {
    onSave.mockRejectedValueOnce(new Error("Network down"));
    act(() => form.setValue("name", "Europe wholesale"));

    await act(async () => form.save());

    expect(form.hasSaveFailed).toBe(true);
    expect(saveBar.hide).toHaveBeenCalledTimes(1);
    expect(form.values.name).toBe("Europe wholesale");
  });

  it("saves once when Save is clicked twice before the first save ends", async () => {
    let finishSave: () => void = () => undefined;
    onSave.mockImplementationOnce(() => new Promise<void>((resolve) => (finishSave = resolve)));
    act(() => form.setValue("name", "Europe wholesale"));

    await act(async () => {
      void form.save();
      void form.save();
    });
    await act(async () => finishSave());

    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("saves again after a failed save", async () => {
    onSave.mockRejectedValueOnce(new Error("Network down"));
    act(() => form.setValue("name", "Europe wholesale"));

    await act(async () => form.save());
    await act(async () => form.save());

    expect(onSave).toHaveBeenCalledTimes(2);
  });

  it("reports a save bar that refuses to show, instead of leaving the rejection unhandled", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    saveBar.show.mockRejectedValueOnce(new Error("No save bar"));

    await act(async () => form.setValue("name", "Europe wholesale"));

    expect(consoleError).toHaveBeenCalledWith(expect.stringContaining("could not be shown"), expect.any(Error));
    consoleError.mockRestore();
  });

  it("puts the saved values back when the merchant discards", () => {
    act(() => form.setValue("name", "Europe wholesale"));

    act(() => form.discard());

    expect(form.values).toEqual(SAVED);
  });

  it("moves focus to the first invalid field in the page when saving fails validation", async () => {
    document.body.append(container);
    act(() => root.render(<FieldsProbe />));
    act(() => form.setValue("tags", []));

    await act(async () => form.save());

    expect(document.activeElement).toBe(container.querySelector('[data-testid="name"]'));
    container.remove();
  });

  it("does not move focus when the form is valid and saves", async () => {
    document.body.append(container);
    act(() => root.render(<FieldsProbe />));
    act(() => form.setValue("name", "Europe wholesale"));
    act(() => form.setValue("tags", ["a"]));

    await act(async () => form.save());

    expect(document.activeElement).toBe(document.body);
    container.remove();
  });
});

describe("useSaveBarForm with starting values", () => {
  function DraftProbe(): ReactElement {
    form = useSaveBarForm({
      saveBarId: "test-bar",
      savedValues: { ...SAVED, name: "" },
      initialValues: SAVED,
      validate,
      onSave,
    });
    return <div />;
  }

  it("opens on the starting values with the save bar showing, and Discard goes back to the saved ones", () => {
    act(() => root.render(<DraftProbe />));

    expect(form.values).toEqual(SAVED);
    expect(saveBar.show).toHaveBeenCalledWith("test-bar");

    act(() => form.discard());

    expect(form.values).toEqual({ ...SAVED, name: "" });
    expect(saveBar.hide).toHaveBeenLastCalledWith("test-bar");
  });
});

