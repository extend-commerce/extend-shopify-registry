/** Fired by a link whose command is `--copy`, with the target's text as `detail`. The preview host listens and writes it to the clipboard. */
export const COPY_TEXT_EVENT = "polish-copy-text";

/** An element that a button or link can aim at with `commandFor`. `s-modal` is the one POS element that listens. */
export interface CommandReceiver extends HTMLElement {
  receiveCommand(command: string): void;
}

function isCommandReceiver(element: HTMLElement): element is CommandReceiver {
  return typeof Reflect.get(element, "receiveCommand") === "function";
}

function findTarget(source: HTMLElement, targetId: string): HTMLElement | null {
  const root = source.getRootNode();
  if (root instanceof Document || root instanceof ShadowRoot) return root.getElementById(targetId);
  return null;
}

/**
 * Runs what `command` and `commandFor` say, as the browser's invoker commands do. Browsers do not
 * support custom `--` commands on every element yet, so the preview does it itself.
 * `--copy` fires `COPY_TEXT_EVENT` with the target's text. An unknown target does nothing, as in the browser.
 */
export function runCommand(source: HTMLElement, command: string, targetId: string | undefined): void {
  if (!targetId) return;
  const target = findTarget(source, targetId);
  if (!target) return;
  if (command === "--copy") {
    source.dispatchEvent(new CustomEvent(COPY_TEXT_EVENT, { detail: target.textContent ?? "", bubbles: true, composed: true }));
    return;
  }
  if (isCommandReceiver(target)) target.receiveCommand(command);
}
