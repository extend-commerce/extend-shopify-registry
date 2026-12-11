import { createFetchStandIn } from "../apis/fetch-stand-in";
import { createShopifyStandIn, type ShopifyStandIn } from "../apis/create-shopify-stand-in";
import { createNavigationStandIn, type PreviewNavigation } from "../apis/navigation-stand-in";
import type { StandInHostEvents } from "../apis/stand-in-settings";
import type { PosScenarioTarget, ResolvedScenarioRun } from "../scenarios/pos-scenario";
import { HOST_BRIDGE_KEY, type PosHostBridge } from "./host-bridge";

export interface PreviewSessionOptions {
  /** The page's global object. The session puts the stand-ins on it and takes them off again in `dispose`. */
  scope: object;
  run: ResolvedScenarioRun;
  hostEvents: StandInHostEvents;
  /** Where the bundled target files are served, ending in a slash. */
  entryBaseUrl: string;
  loadModule(url: string): Promise<unknown>;
  /** Called when a screen drawn after a navigation fails. The first draw rejects from `runTarget` instead. */
  onRunError(error: unknown): void;
}

export interface PreviewSession {
  /** Draws a target file into `mount`. It rejects with the extension's own error, for example a stand-in method it needs and does not have. */
  runTarget(target: PosScenarioTarget, mount: Element): Promise<void>;
  /** Clears what a target drew into `mount` and stops listening for its navigation. */
  stopTarget(mount: Element): void;
  dispose(): void;
}

type RestoreGlobal = () => void;

function installGlobal(scope: object, name: string, value: unknown): RestoreGlobal {
  const previous = Object.getOwnPropertyDescriptor(scope, name);
  Object.defineProperty(scope, name, { value, configurable: true, writable: true, enumerable: true });
  return () => {
    if (previous) Object.defineProperty(scope, name, previous);
    else Reflect.deleteProperty(scope, name);
  };
}

function readEntryFunction(loaded: unknown, moduleName: string): () => unknown {
  const entry = typeof loaded === "object" && loaded !== null ? Reflect.get(loaded, "default") : undefined;
  if (typeof entry !== "function") throw new Error(`${moduleName} has no default export. A target file exports an async function that calls render().`);
  return () => entry();
}

/**
 * Runs the target files of one scenario. It installs the `shopify` stand-in, `navigation`, `fetch` and
 * `window.close`, and the bridge that lets the `preact` shim find the mount of the running target.
 */
export function createPreviewSession(options: PreviewSessionOptions): PreviewSession {
  const { scope, run, hostEvents } = options;
  const standIn: ShopifyStandIn = createShopifyStandIn(run.standIn, hostEvents);
  const unmounts = new Map<Element, () => void>();
  const stopListening = new Map<Element, () => void>();
  let activeMount: Element | undefined;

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
    installGlobal(scope, "fetch", createFetchStandIn(run.fetch)),
    installGlobal(scope, "close", () => hostEvents.closeModal()),
    installGlobal(scope, HOST_BRIDGE_KEY, bridge),
  ];
  let restoreNavigation: RestoreGlobal | undefined;

  function resetNavigation(): PreviewNavigation {
    restoreNavigation?.();
    const navigation = createNavigationStandIn();
    restoreNavigation = installGlobal(scope, "navigation", navigation);
    return navigation;
  }

  async function drawTarget(target: PosScenarioTarget, mount: Element): Promise<void> {
    const entry = readEntryFunction(await options.loadModule(`${options.entryBaseUrl}${target.module}.js`), target.module);
    activeMount = mount;
    standIn.setTarget(target.target);
    await entry();
  }

  function stopTarget(mount: Element): void {
    stopListening.get(mount)?.();
    stopListening.delete(mount);
    unmounts.get(mount)?.();
    unmounts.delete(mount);
  }

  return {
    async runTarget(target, mount) {
      const navigation = resetNavigation();
      // Each screen of a modal runs in its own sandbox in POS, so a new entry draws the target again.
      const redraw = (): void => {
        unmounts.get(mount)?.();
        drawTarget(target, mount).catch(options.onRunError);
      };
      navigation.addEventListener("currententrychange", redraw);
      stopListening.set(mount, () => navigation.removeEventListener("currententrychange", redraw));
      await drawTarget(target, mount);
    },
    stopTarget,
    dispose() {
      for (const mount of new Set([...unmounts.keys(), ...stopListening.keys()])) stopTarget(mount);
      restoreNavigation?.();
      for (const restore of restores.reverse()) restore();
    },
  };
}
