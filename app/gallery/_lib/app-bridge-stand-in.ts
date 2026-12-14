// The gallery preview runs outside the Shopify admin, where App Bridge does not exist. Templates call
// the real `shopify.saveBar`, `shopify.toast` and `shopify.resourcePicker`, so the preview supplies
// the same surface here. It is only the preview's: a bar, a toast and a labelled picker dialog.
// It installs nothing when a real `shopify` is already on the page.

import { openResourcePickerStandIn } from "./resource-picker-stand-in";

const SAVE_BAR_TAG = "ui-save-bar";
const BAR_HEIGHT_REM = 3.5;
const DEFAULT_TOAST_DURATION_MS = 5000;

const BAR_STYLES = `
  :host { display: contents; }
  [hidden] { display: none !important; }
  .bar {
    position: fixed; inset: 0 0 auto 0; z-index: 1000; box-sizing: border-box;
    height: ${BAR_HEIGHT_REM}rem; display: flex; align-items: center; gap: 0.75rem; padding: 0 1rem;
    background: var(--es-bg-accent, #101010); color: var(--es-text-brand-on-accent, #fff);
    font: inherit;
  }
  .title { font-weight: 600; }
  .tag { color: #b5b5b5; }
  .actions { margin-inline-start: auto; display: flex; gap: 0.5rem; }
  button {
    font: inherit; font-weight: 550; cursor: pointer; border-radius: 0.5rem; border: 0;
    padding: 0.375rem 0.75rem; background: #303030; color: #fff;
  }
  button.save { background: #fff; color: #101010; }
  button:focus-visible { outline: 2px solid var(--es-border-focus, #5083f0); outline-offset: 2px; }
  button:disabled { opacity: 0.6; cursor: default; }
`;

function createBarContent(): { root: HTMLElement; discardButton: HTMLButtonElement; saveButton: HTMLButtonElement } {
  const root = document.createElement("div");
  root.className = "bar";
  root.setAttribute("role", "region");
  root.setAttribute("aria-label", "Save bar");
  const title = Object.assign(document.createElement("span"), { className: "title", textContent: "Unsaved changes" });
  const tag = Object.assign(document.createElement("span"), { className: "tag", textContent: "Preview stand-in" });
  const actions = Object.assign(document.createElement("div"), { className: "actions" });
  const discardButton = Object.assign(document.createElement("button"), { className: "discard", textContent: "Discard" });
  const saveButton = Object.assign(document.createElement("button"), { className: "save", textContent: "Save" });
  actions.append(discardButton, saveButton);
  root.append(title, tag, actions);
  return { root, discardButton, saveButton };
}

type SaveBarElement = HTMLElement & {
  show(): Promise<void>;
  hide(): Promise<void>;
  toggle(): Promise<void>;
};

// Built on demand: a class that extends HTMLElement cannot even be declared where there is no DOM,
// and Next renders the preview on the server before it reaches the browser.
function createPreviewSaveBarClass(): CustomElementConstructor {
  class PreviewSaveBar extends HTMLElement {
    #isShowing = false;
    #observer: MutationObserver | undefined;
    #bar: ReturnType<typeof createBarContent> | undefined;

    get showing(): boolean {
      return this.#isShowing;
    }

    connectedCallback(): void {
      const shadowRoot = this.shadowRoot ?? this.attachShadow({ mode: "open" });
      const style = Object.assign(document.createElement("style"), { textContent: BAR_STYLES });
      this.#bar = createBarContent();
      this.#bar.discardButton.addEventListener("click", () => this.#findButton(false)?.click());
      this.#bar.saveButton.addEventListener("click", () => this.#findButton(true)?.click());
      shadowRoot.replaceChildren(style, this.#bar.root);
      this.#observer = new MutationObserver(() => this.#render());
      this.#observer.observe(this, { attributes: true, subtree: true, attributeFilter: ["loading", "disabled"] });
      this.#render();
    }

    disconnectedCallback(): void {
      this.#observer?.disconnect();
    }

    async show(): Promise<void> {
      this.#isShowing = true;
      this.#render();
      this.dispatchEvent(new Event("show"));
    }

    async hide(): Promise<void> {
      this.#isShowing = false;
      this.#render();
      this.dispatchEvent(new Event("hide"));
    }

    async toggle(): Promise<void> {
      await (this.#isShowing ? this.hide() : this.show());
    }

    #findButton(isPrimary: boolean): HTMLButtonElement | null {
      const buttons = Array.from(this.querySelectorAll("button"));
      return buttons.find((button) => button.hasAttribute("variant") === isPrimary) ?? null;
    }

    #render(): void {
      if (!this.#bar) return;
      const { root, discardButton, saveButton } = this.#bar;
      root.hidden = !this.#isShowing;
      const discard = this.#findButton(false);
      const save = this.#findButton(true);
      discardButton.disabled = discard?.hasAttribute("disabled") ?? false;
      saveButton.disabled = (save?.hasAttribute("disabled") ?? false) || (save?.hasAttribute("loading") ?? false);
      saveButton.textContent = save?.hasAttribute("loading") ? "Saving" : "Save";
    }
  }
  return PreviewSaveBar;
}

function isSaveBarElement(element: HTMLElement | null): element is SaveBarElement {
  return element?.localName === SAVE_BAR_TAG && typeof Reflect.get(element, "show") === "function";
}

function findSaveBar(id: string): SaveBarElement {
  const element = document.getElementById(id);
  if (!isSaveBarElement(element)) throw new Error(`No save bar has the id "${id}"`);
  return element;
}

type ToastOptions = { duration?: number; isError?: boolean };

function showToast(message: string, options: ToastOptions = {}): string {
  const toast = document.createElement("div");
  toast.setAttribute("role", "status");
  toast.textContent = message;
  toast.style.cssText = [
    "position: fixed",
    `top: ${BAR_HEIGHT_REM + 0.75}rem`,
    "left: 50%",
    "transform: translateX(-50%)",
    "z-index: 1001",
    "padding: 0.5rem 1rem",
    "border-radius: 0.5rem",
    `background: ${options.isError ? "var(--es-bg-critical-accent, #d82019)" : "var(--es-bg-accent, #101010)"}`,
    "color: #fff",
  ].join(";");
  document.body.append(toast);
  setTimeout(() => toast.remove(), options.duration ?? DEFAULT_TOAST_DURATION_MS);
  return crypto.randomUUID();
}

// Polaris reads `window.shopify` to learn it runs inside the admin. It then leaves the page header
// (title, breadcrumb, actions) to the admin, so the preview would show no header at all. The stand-in
// stays out of sight for that read. A click Polaris forwards into the app has the app's own frame
// above Polaris, and that read gets the stand-in. The getter's own frame is dropped: once bundled,
// this file's name is gone, so the frame cannot be recognised by name.
export function isReadByPolaris(stack: string | undefined): boolean {
  if (!stack) return false;
  const scriptFrames = stack.split("\n").filter((line) => /\.js\b|\.tsx?\b|_next\b/.test(line));
  const callers = scriptFrames.slice(1);
  return callers.length > 0 && callers.every((line) => /polaris[\w.-]*\.js/.test(line));
}

export function installAppBridgeStandIn(): void {
  if (typeof window === "undefined" || "shopify" in window) return;
  if (!customElements.get(SAVE_BAR_TAG)) customElements.define(SAVE_BAR_TAG, createPreviewSaveBarClass());
  const standIn = {
    saveBar: {
      show: async (id: string) => findSaveBar(id).show(),
      hide: async (id: string) => findSaveBar(id).hide(),
      toggle: async (id: string) => findSaveBar(id).toggle(),
    },
    toast: { show: showToast },
    resourcePicker: openResourcePickerStandIn,
  };
  Object.defineProperty(window, "shopify", {
    configurable: true,
    get: () => (isReadByPolaris(new Error().stack) ? undefined : standIn),
  });
}
