"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { PosDevice } from "../apis/stand-in-settings";
import { applyLookVariables } from "../look/apply-look-variables";
import { findScenarioState, resolveScenarioRun, type PosScenario } from "../scenarios/pos-scenario";
import { DetailScreenChrome, HomeGridChrome, ModalSheetChrome } from "./host-chromes";
import { resolveHostLayout } from "./host-layout";
import { HOST_STYLES } from "./host-styles";
import { createPreviewSession, type PreviewSession } from "./preview-session";
import { createToastController } from "./toast-controller";

// The bundles are plain files under public/, built by scripts/build-pos-previews.mjs, so the bundler must leave the import alone.
function loadBundledModule(url: string): Promise<unknown> {
  return import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url);
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * The page a POS preview iframe shows. It draws the host chrome for the template's target, installs the
 * `shopify` stand-in and runs the template's own bundled target files into the chrome's mounts.
 * Everything it draws is an approximation of the POS app.
 */
export function PosPreviewHost({ scenario, stateKey, device, entryBaseUrl }: { scenario: PosScenario; stateKey: string | undefined; device: PosDevice; entryBaseUrl: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const layout = useMemo(() => resolveHostLayout(scenario), [scenario]);
  const [session, setSession] = useState<PreviewSession | null>(null);
  const [entryMount, setEntryMount] = useState<HTMLDivElement | null>(null);
  const [sheetMount, setSheetMount] = useState<HTMLDivElement | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(layout.isSheetOpenAtStart || findScenarioState(scenario, stateKey).overrides.isModalOpen === true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const closeSheet = useCallback(() => setIsSheetOpen(false), []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    applyLookVariables(root);
    let isCancelled = false;
    let activeSession: PreviewSession | undefined;
    const toasts = createToastController(setToastMessage);
    // The elements extend HTMLElement, which the server does not have, so they load in the browser only.
    void import("../elements/define-pos-elements").then(({ definePosElements }) => {
      if (isCancelled) return;
      definePosElements();
      activeSession = createPreviewSession({
        scope: window,
        run: resolveScenarioRun(scenario, stateKey, device),
        entryBaseUrl,
        loadModule: loadBundledModule,
        onRunError: (error) => setErrorMessage(describeError(error)),
        hostEvents: {
          presentModal: () => setIsSheetOpen(true),
          showToast: (message) => toasts.show(message),
          closeModal: closeSheet,
        },
      });
      setSession(activeSession);
    });
    return () => {
      isCancelled = true;
      toasts.dispose();
      activeSession?.dispose();
      setSession(null);
    };
  }, [scenario, stateKey, device, entryBaseUrl, closeSheet]);

  useEffect(() => {
    if (!session || !entryMount || layout.entryPlacement === "modal") return;
    session.runTarget(layout.entry, entryMount).catch((error: unknown) => setErrorMessage(describeError(error)));
    return () => session.stopTarget(entryMount);
  }, [session, entryMount, layout]);

  useEffect(() => {
    if (!session || !sheetMount || !layout.modalTarget) return;
    session.runTarget(layout.modalTarget, sheetMount).catch((error: unknown) => setErrorMessage(describeError(error)));
    return () => session.stopTarget(sheetMount);
  }, [session, sheetMount, layout]);

  const isEntryInChrome = layout.entryPlacement !== "modal";
  return (
    <div ref={rootRef} className="host" data-testid="pos-preview-host" data-device={device}>
      <style>{HOST_STYLES}</style>
      {layout.backdrop === "home-grid" ? (
        <HomeGridChrome device={device} tileMountRef={isEntryInChrome ? setEntryMount : null} />
      ) : (
        <DetailScreenChrome
          device={device}
          blockMountRef={layout.entryPlacement === "block" ? setEntryMount : null}
          menuItemMountRef={layout.entryPlacement === "menu-item" ? setEntryMount : null}
        />
      )}
      {isSheetOpen && layout.modalTarget ? <ModalSheetChrome device={device} mountRef={setSheetMount} onClose={closeSheet} /> : null}
      {toastMessage ? (
        <div className="toast" role="status">
          {toastMessage}
        </div>
      ) : null}
      {errorMessage ? (
        <div className="run-error" role="alert">
          <strong>The extension failed to run in the preview</strong>
          {errorMessage}
        </div>
      ) : null}
    </div>
  );
}
