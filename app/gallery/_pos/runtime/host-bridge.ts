/** The global the preview host sets on the page. The `preact` shim of every bundled extension reads it. */
export const HOST_BRIDGE_KEY = "__polishPosHost";

export interface PosHostBridge {
  /** The element that `render(vnode, document.body)` draws into for the target that is running. */
  mountForBody(): Element;
  /** The shim tells the host how to clear what it drew, so the host can close a screen. */
  registerUnmount(container: Element, unmount: () => void): void;
}

function isHostBridge(candidate: unknown): candidate is PosHostBridge {
  return typeof candidate === "object" && candidate !== null && typeof Reflect.get(candidate, "mountForBody") === "function" && typeof Reflect.get(candidate, "registerUnmount") === "function";
}

export function readHostBridge(scope: object): PosHostBridge | undefined {
  const candidate = Reflect.get(scope, HOST_BRIDGE_KEY);
  return isHostBridge(candidate) ? candidate : undefined;
}
