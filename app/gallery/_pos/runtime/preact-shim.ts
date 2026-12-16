import { render as renderWithPreact } from "preact";

import { readHostBridge } from "./host-bridge";

export * from "preact";

/**
 * The only way the preview reaches into an extension's code. Shopify's scaffolds call `render(<App />, document.body)`,
 * and in the preview `document.body` is the page, so the call is redirected to the host's mount for the running target.
 * The build script swaps this file in for every `preact` import of an extension.
 */
export const render: typeof renderWithPreact = (vnode, parent) => {
  const bridge = readHostBridge(globalThis);
  if (!bridge || parent !== document.body) {
    renderWithPreact(vnode, parent);
    return;
  }
  const mount = bridge.mountForBody();
  renderWithPreact(vnode, mount);
  bridge.registerUnmount(mount, () => renderWithPreact(null, mount));
};
