import type { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith, queryRequired } from "../../_pos/elements/shadow-dom";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { drawFieldIcon } from "./field-icons";
import { isFileAccepted, writeFakePath } from "./file-accept";
import { DROP_ZONE_SPEC } from "./form-element-specs";
import { ERROR_ID } from "./form-field-base";

const DROP_ZONE_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
  .label { margin-block-end: var(--ext-space-small-200); color: var(--ext-color-field-label); font-size: var(--ext-font-size-small); }
  .zone { box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--ext-space-small-200); min-block-size: var(--ext-size-dropzone-min-height); padding: var(--ext-space-base); border: var(--ext-size-border-large) dashed var(--ext-color-border); border-radius: var(--ext-radius-base); background: var(--ext-color-subdued-fill); text-align: center; }
  :host([data-dragging]) .zone { border-color: var(--ext-color-action); background: var(--ext-color-selected-fill); }
  :host([data-invalid]) .zone { border-color: var(--ext-color-critical); }
  :host([data-disabled]) .zone { opacity: var(--ext-state-disabled-opacity); }
  .upload { inline-size: var(--ext-size-icon); block-size: var(--ext-size-icon); color: var(--ext-color-action); }
  .upload svg { display: block; inline-size: 100%; block-size: 100%; fill: currentColor; }
  .add { margin: 0; padding: var(--ext-space-small-200) var(--ext-space-base); border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-button); background: var(--ext-color-subdued-fill); color: var(--ext-color-link); font: inherit; font-weight: var(--ext-font-weight-strong); cursor: pointer; }
  .add:disabled { cursor: default; }
  .add:focus-visible { outline: var(--ext-state-focus-width) solid var(--ext-color-action); outline-offset: var(--ext-size-border-base); }
  .files { margin: 0; padding: 0; list-style: none; color: var(--ext-color-field-value); font-size: var(--ext-font-size-small); }
  .picker { position: absolute; inline-size: var(--ext-size-sr-only); block-size: var(--ext-size-sr-only); opacity: 0; pointer-events: none; }
  .error { margin-block-start: var(--ext-space-small-300); color: var(--ext-color-critical-text); font-size: var(--ext-font-size-small); line-height: var(--ext-font-line-height); }
`;

/** A place to add files by pressing its button or by dropping them. Files the `accept` list refuses fire `droprejected` and are not kept. */
export class SDropZoneElement extends ExtensionElement {
  static readonly spec = DROP_ZONE_SPEC;
  static readonly styles = DROP_ZONE_STYLES;

  #files: File[] = [];

  /** The files chosen, read-only. The types give it on the element, though it is not among the props. */
  get files(): readonly File[] {
    return this.#files;
  }

  protected buildContent(root: ShadowRoot): void {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.className = "picker";
    picker.tabIndex = -1;
    picker.addEventListener("input", () => this.takeFiles(picker.files ? [...picker.files] : [], "input"));
    picker.addEventListener("change", (event) => {
      event.stopPropagation();
      picker.value = "";
      this.emit("change");
    });
    const add = createElementWith("button", "add", document.createTextNode("Add file")) as HTMLButtonElement;
    add.type = "button";
    add.addEventListener("click", () => picker.click());
    const upload = createElementWith("span", "upload");
    const drawing = drawFieldIcon("upload");
    if (drawing) upload.append(drawing);
    const zone = createElementWith("div", "zone", upload, add, createElementWith("ul", "files"), picker);
    zone.addEventListener("dragover", (event) => this.showDrag(event, true));
    zone.addEventListener("dragleave", (event) => this.showDrag(event, false));
    zone.addEventListener("drop", (event) => this.dropFiles(event));
    const error = createElementWith("div", "error");
    error.id = ERROR_ID;
    error.setAttribute("role", "alert");
    error.hidden = true;
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(createElementWith("div", "label"), zone, error, responsive);
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    // Setting `value` to the empty string is how a template clears the files.
    if ((readText(this.getPropValue("value")) ?? "") === "" && this.#files.length > 0) this.#files = [];
    const isDisabled = this.getPropValue("disabled") === true;
    const label = readText(this.getPropValue("label")) ?? "";
    const labelElement = queryRequired(root, ".label");
    labelElement.textContent = label;
    labelElement.hidden = label === "";
    const picker = queryRequired<HTMLInputElement>(root, ".picker");
    picker.disabled = isDisabled;
    picker.multiple = this.getPropValue("multiple") === true;
    picker.accept = readText(this.getPropValue("accept")) ?? "";
    picker.required = this.getPropValue("required") === true;
    const name = readText(this.getPropValue("name"));
    if (name === undefined) picker.removeAttribute("name");
    else picker.name = name;
    const add = queryRequired<HTMLButtonElement>(root, ".add");
    add.disabled = isDisabled;
    const accessibilityLabel = readText(this.getPropValue("accessibilityLabel")) ?? (label === "" ? undefined : label);
    if (accessibilityLabel === undefined) add.removeAttribute("aria-label");
    else add.setAttribute("aria-label", accessibilityLabel);
    queryRequired(root, ".files").replaceChildren(...this.#files.map((file) => createElementWith("li", "file", document.createTextNode(file.name))));
    const error = readText(this.getPropValue("error")) ?? "";
    const errorElement = queryRequired(root, ".error");
    errorElement.textContent = error;
    errorElement.hidden = error === "";
    add.setAttribute("aria-invalid", String(error !== ""));
    if (error === "") add.removeAttribute("aria-describedby");
    else add.setAttribute("aria-describedby", ERROR_ID);
    this.toggleAttribute("data-invalid", error !== "");
    this.toggleAttribute("data-disabled", isDisabled);
  }

  private showDrag(event: DragEvent, isOver: boolean): void {
    if (this.getPropValue("disabled") === true) return;
    event.preventDefault();
    this.toggleAttribute("data-dragging", isOver);
  }

  private dropFiles(event: DragEvent): void {
    event.preventDefault();
    this.removeAttribute("data-dragging");
    if (this.getPropValue("disabled") === true || !event.dataTransfer) return;
    this.takeFiles([...event.dataTransfer.files], "drop");
    this.emit("change");
  }

  /** Keeps the accepted files, reports the others, and fires `input` for what was kept. With `multiple` off only the first file stays. */
  private takeFiles(incoming: readonly File[], source: "input" | "drop"): void {
    const accept = readText(this.getPropValue("accept")) ?? "";
    const accepted = incoming.filter((file) => isFileAccepted(file, accept));
    const rejected = incoming.filter((file) => !isFileAccepted(file, accept));
    if (rejected.length > 0) this.dispatchEvent(new CustomEvent("droprejected", { detail: rejected, bubbles: true, composed: true }));
    if (accepted.length === 0) return;
    this.#files = this.getPropValue("multiple") === true ? accepted : accepted.slice(0, 1);
    this.setPropValue("value", writeFakePath(this.#files));
    if (source === "drop") this.emit("input");
  }
}

export const DROP_ZONE_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SDropZoneElement];
