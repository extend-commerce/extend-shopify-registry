"use client";

import type { Cart, LineItem } from "@shopify/ui-extensions/point-of-sale";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { PosDevice } from "../apis/stand-in-settings";
import { applyLookVariables } from "../look/apply-look-variables";
import type { LookMode } from "../look/pos-look-tokens";
import { findScenarioState, resolveScenarioRun, type PosScenario } from "../scenarios/pos-scenario";
import { describeCartLine, DetailScreenChrome, HomeGridChrome, ModalSheetChrome, PostPurchaseScreenChrome, type CartLineSummary, type OrderLineSummary } from "./host-chromes";
import { type HostLayout, resolveHostLayout } from "./host-layout";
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

function describePreviewLine(contextLine: LineItem | undefined, cart: Cart | null, fallbackCurrency: string | undefined): CartLineSummary | null {
  const live = contextLine ? cart?.lineItems.find((lineItem) => lineItem.uuid === contextLine.uuid) : undefined;
  const line = live ?? contextLine;
  if (!line) return null;
  return describeCartLine(line, cart?.currency ?? fallbackCurrency ?? "USD");
}

function BackdropChrome({
  layout,
  device,
  cart,
  cartLine,
  orderName,
  orderLines,
  setEntryMount,
}: {
  layout: HostLayout;
  device: PosDevice;
  cart: Cart | null;
  cartLine: CartLineSummary | null;
  orderName: string;
  orderLines: readonly OrderLineSummary[];
  setEntryMount: (element: HTMLDivElement | null) => void;
}) {
  const isEntryInChrome = layout.entryPlacement !== "modal";
  const blockMountRef = layout.entryPlacement === "block" ? setEntryMount : null;
  const menuItemMountRef = layout.entryPlacement === "menu-item" ? setEntryMount : null;
  if (layout.backdrop === "home-grid") return <HomeGridChrome device={device} cart={cart} tileMountRef={isEntryInChrome ? setEntryMount : null} />;
  if (layout.backdrop === "post-purchase-screen") return <PostPurchaseScreenChrome device={device} blockMountRef={blockMountRef} menuItemMountRef={menuItemMountRef} />;
  return <DetailScreenChrome device={device} blockMountRef={blockMountRef} menuItemMountRef={menuItemMountRef} kind={layout.detailKind} cartLine={cartLine} orderName={orderName} orderLines={orderLines} />;
}

/**
 * The page a POS preview iframe shows. It draws the host chrome for the template's target, installs the
 * `shopify` stand-in and runs the template's own bundled target files into the chrome's mounts.
 * Everything it draws is an approximation of the POS app.
 */
export function PosPreviewHost({ scenario, stateKey, device, mode, entryBaseUrl }: { scenario: PosScenario; stateKey: string | undefined; device: PosDevice; mode: LookMode; entryBaseUrl: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const layout = useMemo(() => resolveHostLayout(scenario), [scenario]);
  const resolved = useMemo(() => resolveScenarioRun(scenario, stateKey, device), [scenario, stateKey, device]);
  const [session, setSession] = useState<PreviewSession | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [entryMount, setEntryMount] = useState<HTMLDivElement | null>(null);
  const [sheetMount, setSheetMount] = useState<HTMLDivElement | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(layout.isSheetOpenAtStart || findScenarioState(scenario, stateKey).overrides.isModalOpen === true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const closeSheet = useCallback(() => setIsSheetOpen(false), []);

  useEffect(() => {
    if (rootRef.current) applyLookVariables(rootRef.current, mode);
  }, [mode]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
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

  useEffect(() => session?.watchCart(setCart), [session]);

  useEffect(() => {
    if (!session || !entryMount || layout.entryPlacement === "modal") return;
    session.runTarget(layout.entry, entryMount).catch((error: unknown) => setErrorMessage(describeError(error)));
    return () => session.stopTarget(entryMount);
  }, [session, entryMount, layout]);

  useEffect(() => {
    if (!session || !sheetMount || !layout.modalTarget) return;
    const { openScreen } = findScenarioState(scenario, stateKey).overrides;
    const start = session.runTarget(layout.modalTarget, sheetMount).then(() => (openScreen ? session.navigate(openScreen.url, openScreen.state) : undefined));
    start.catch((error: unknown) => setErrorMessage(describeError(error)));
    return () => session.stopTarget(sheetMount);
  }, [session, sheetMount, layout, scenario, stateKey]);

  return (
    <div ref={rootRef} className="host" data-testid="pos-preview-host" data-device={device} data-mode={mode}>
      <style>{HOST_STYLES}</style>
      <BackdropChrome
        layout={layout}
        device={device}
        cart={cart}
        cartLine={describePreviewLine(resolved.standIn.context.cartLineItem, cart, resolved.standIn.cart.currency)}
        orderName={resolved.standIn.context.order?.name ?? "Order"}
        orderLines={scenario.nativeLines ?? []}
        setEntryMount={setEntryMount}
      />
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
