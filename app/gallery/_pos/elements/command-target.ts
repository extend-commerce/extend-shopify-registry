/** Fired by a link whose command is `--copy`, with the target's text as `detail`. The preview host listens and writes it to the clipboard. */
export const COPY_TEXT_EVENT = "polish-copy-text";

/** Fired by the close control of `s-page`. The preview host listens and closes the sheet. Kept here, away from the element classes, so the host can import it on the server. */
export const PAGE_CLOSE_EVENT = "polish-page-close";

/** Fired by the back control of `s-page` on a screen that was pushed by `navigation.navigate()`. The preview session listens and goes back one entry. */
export const PAGE_BACK_EVENT = "polish-page-back";

/** The name of the event a button or link sends to the element `commandFor` names, as the browser's invoker commands do. */
export const COMMAND_EVENT = "command";

/** Reads the command off a `command` event, whether it is a browser `CommandEvent` or one the previewer made. */
export function readCommand(event: Event): string | undefined {
  const command = Reflect.get(event, "command");
  return typeof command === "string" ? command : undefined;
}

function findTarget(source: HTMLElement, targetId: string): HTMLElement | null {
  const root = source.getRootNode();
  if (root instanceof Document || root instanceof ShadowRoot) return root.getElementById(targetId);
  return null;
}

/**
 * Runs what `command` and `commandFor` say. The target gets a `command` event with `command` and `source` set,
 * which is what the browser's `CommandEvent` carries. Browsers do not send custom `--` commands to custom
 * elements yet, so the preview builds the event itself. `s-modal` and the date and time pickers listen for it.
 * `--copy` fires `COPY_TEXT_EVENT` with the target's text instead. An unknown target does nothing, as in the browser.
 */
export function runCommand(source: HTMLElement, command: string, targetId: string | undefined): void {
  if (!targetId) return;
  const target = findTarget(source, targetId);
  if (!target) return;
  if (command === "--copy") {
    // A clipboard item writes its own text and reports `copy` or `copyerror`, as the real one does.
    const copyToClipboard = Reflect.get(target, "copyToClipboard");
    if (typeof copyToClipboard === "function") {
      copyToClipboard.call(target);
      return;
    }
    source.dispatchEvent(new CustomEvent(COPY_TEXT_EVENT, { detail: target.textContent ?? "", bubbles: true, composed: true }));
    return;
  }
  target.dispatchEvent(Object.assign(new Event(COMMAND_EVENT, { cancelable: true }), { command, source }));
}
