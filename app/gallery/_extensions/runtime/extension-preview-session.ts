import { createExtensionFetchStandIn } from "../apis/extension-fetch-stand-in";
import type { ExtensionHostEvents } from "../apis/extension-stand-in-settings";
import { createExtensionStandIn } from "../apis/create-extension-stand-in";
import type { SignalClassMemory } from "../apis/remembered-signal-factory";
import { observeSummary, type SummaryView } from "../apis/summary-source";
import { HOST_BRIDGE_KEY, type PosHostBridge } from "../../_pos/runtime/host-bridge";
import { installGlobal, readEntryFunction, type RestoreGlobal } from "../../_pos/runtime/preview-session";
import type { ExtensionScenarioTarget, ResolvedExtensionRun } from "../scenarios/extension-scenario";

export interface ExtensionSessionOptions {
  /** The page's global object. The session puts the stand-ins on it and takes them off again in `dispose`. */
  scope: object;
  run: ResolvedExtensionRun;
  hostEvents: ExtensionHostEvents;
  /** Where the bundled target files are served, ending in a slash. */
  entryBaseUrl: string;
  loadModule(url: string): Promise<unknown>;
}

// A bundle's module evaluates once per page and hands its `Signal` class over then, so the class has to outlive a session.
const PAGE_SIGNAL_MEMORY: SignalClassMemory = { signalClass: undefined };

export interface ExtensionSession {
  /** Draws a target file into `mount`. It rejects with the extension's own error, for example a stand-in member it needs and does not have. */
  runTarget(target: ExtensionScenarioTarget, mount: Element): Promise<void>;
  /** Clears what a target drew into `mount`. */
  stopTarget(mount: Element): void;
  /** Calls `listener` at once and after every change to the cart or order, so the host's own summary agrees with the extension. Returns the unsubscribe. */
  watchSummary(listener: (view: SummaryView) => void): () => void;
  dispose(): void;
}

/**
 * Runs the target files of one scenario. It installs the `shopify` stand-in, `fetch`, `navigation` for customer
 * accounts, and the bridge that lets the `preact` shim find the mount of the running target.
 */
export function createExtensionSession(options: ExtensionSessionOptions): ExtensionSession {
  const { scope, run, hostEvents } = options;
  const fetchStandIn = createExtensionFetchStandIn(run.fetch);
  const standIn = createExtensionStandIn(run.standIn, hostEvents, fetchStandIn, PAGE_SIGNAL_MEMORY);
  const unmounts = new Map<Element, () => void>();
  // The latest draw of each mount. Stopping a mount removes its entry, so a bundle that finishes loading later is dropped.
  const pendingDraws = new Map<Element, symbol>();
  let activeMount: Element | undefined;
  // Targets draw one after another, in the order they were asked for. The stand-in has one current target, so two bundles
  // that finished loading in the wrong order would leave the first target's members, such as `close()`, on the second.
  let lastDraw: Promise<void> = Promise.resolve();

  const bridge: PosHostBridge = {
    mountForBody() {
      if (!activeMount) throw new Error("render(..., document.body) ran with no target running.");
      return activeMount;
    },
    registerUnmount(container, unmount) {
      unmounts.set(container, unmount);
    },
  };

  const restores: RestoreGlobal[] = [
    installGlobal(scope, "shopify", standIn.shopify),
    installGlobal(scope, "fetch", fetchStandIn),
    installGlobal(scope, HOST_BRIDGE_KEY, bridge),
    ...(standIn.navigation ? [installGlobal(scope, "navigation", standIn.navigation)] : []),
  ];

  function stopTarget(mount: Element): void {
    unmounts.get(mount)?.();
    unmounts.delete(mount);
    pendingDraws.delete(mount);
  }

  async function drawTarget(target: ExtensionScenarioTarget, mount: Element, draw: symbol): Promise<void> {
    const loadedModule = await options.loadModule(`${options.entryBaseUrl}${target.module}.js`);
    if (pendingDraws.get(mount) !== draw) return;
    const entry = readEntryFunction(loadedModule, target.module);
    activeMount = mount;
    standIn.setTarget(target.target);
    await entry();
  }

  return {
    runTarget(target, mount) {
      const draw = Symbol(target.module);
      pendingDraws.set(mount, draw);
      const drawn = lastDraw.then(() => drawTarget(target, mount, draw));
      lastDraw = drawn.catch(() => undefined);
      return drawn;
    },
    stopTarget,
    watchSummary: (listener) => observeSummary(standIn.summary, listener),
    dispose() {
      for (const mount of new Set([...unmounts.keys(), ...pendingDraws.keys()])) stopTarget(mount);
      for (const restore of restores.reverse()) restore();
    },
  };
}
