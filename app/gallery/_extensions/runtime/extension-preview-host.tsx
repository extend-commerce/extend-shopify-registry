"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { SummaryView } from "../apis/summary-source";
import { applyExtensionLook } from "../look/extension-look-tokens";
import { createToastController } from "../../_pos/runtime/toast-controller";
import { findExtensionState, resolveExtensionRun, type ExtensionScenario } from "../scenarios/extension-scenario";
import { ActionModalLayer, FullPage, OrderListPage, OrderStatusPage, ProfilePage } from "./account-pages";
import { CheckoutPage, ThankYouPage } from "./checkout-pages";
import { findFollowedLink, describeDestination, isPressOnAction } from "./followed-link";
import { isModalOpenAtStart, resolveHostLayout, type ExtensionHostLayout } from "./host-layout";
import { HOST_STYLES } from "./host-styles";
import { createExtensionSession, type ExtensionSession } from "./extension-preview-session";
import type { HostWidth } from "./page-parts";

const NOTICE_DURATION_MS = 4000;

// The bundles are plain files under public/, built by scripts/build-pos-previews.mjs, so the bundler must leave the import alone.
function loadBundledModule(url: string): Promise<unknown> {
  return import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url);
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function readSurface(layout: ExtensionHostLayout): "checkout" | "account" {
  return layout.kind === "checkout" || layout.kind === "thank-you" ? "checkout" : "account";
}

interface HostPageProps {
  layout: ExtensionHostLayout;
  width: HostWidth;
  shopName: string;
  orderName: string;
  orderNumber: string;
  summary: SummaryView | null;
  setEntryMount: (element: HTMLDivElement | null) => void;
}

function HostPage({ layout, width, shopName, orderName, orderNumber, summary, setEntryMount }: HostPageProps) {
  const common = { shopName, summary, entryMountRef: setEntryMount };
  const accountProps = { ...common, orderName };
  switch (layout.kind) {
    case "checkout":
      return <CheckoutPage width={width} {...common} />;
    case "thank-you":
      return <ThankYouPage width={width} orderNumber={orderNumber} {...common} />;
    case "order-status":
      return <OrderStatusPage {...accountProps} />;
    case "order-list":
      return <OrderListPage {...accountProps} entryPlacement={layout.entryPlacement} />;
    case "profile":
      return <ProfilePage {...accountProps} />;
    case "full-page":
      return <FullPage {...accountProps} />;
  }
}

/**
 * The page a checkout or customer account preview iframe shows. It draws a stand-in page for the template's target,
 * installs the `shopify` stand-in and runs the template's own bundled target files into the page's mounts.
 * Everything it draws is an approximation of Shopify's pages.
 */
export function ExtensionPreviewHost({ scenario, stateKey, width, entryBaseUrl }: { scenario: ExtensionScenario; stateKey: string | undefined; width: HostWidth; entryBaseUrl: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const layout = useMemo(() => resolveHostLayout(scenario), [scenario]);
  const { standIn } = useMemo(() => resolveExtensionRun(scenario, stateKey), [scenario, stateKey]);
  const [session, setSession] = useState<ExtensionSession | null>(null);
  const [summary, setSummary] = useState<SummaryView | null>(null);
  const [entryMount, setEntryMount] = useState<HTMLDivElement | null>(null);
  const [modalMount, setModalMount] = useState<HTMLDivElement | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(isModalOpenAtStart(layout, findExtensionState(scenario, stateKey).overrides.isModalOpen === true));
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const closeModal = useCallback(() => setIsModalOpen(false), []);

  useEffect(() => {
    if (rootRef.current) applyExtensionLook(rootRef.current);
  }, []);

  useEffect(() => {
    let isCancelled = false;
    let activeSession: ExtensionSession | undefined;
    const toasts = createToastController(setToastMessage);
    // The elements extend HTMLElement, which the server does not have, so they load in the browser only.
    void import("../elements/define-extension-elements").then(({ defineExtensionElements }) => {
      if (isCancelled) return;
      defineExtensionElements();
      activeSession = createExtensionSession({
        scope: window,
        run: resolveExtensionRun(scenario, stateKey),
        entryBaseUrl,
        loadModule: loadBundledModule,
        hostEvents: {
          showToast: (message) => {
            toasts.show(message);
            return () => setToastMessage((current) => (current === message ? null : current));
          },
          closeModal,
          navigate: (url) => setNoticeMessage(describeDestination(url)),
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
  }, [scenario, stateKey, entryBaseUrl, closeModal]);

  useEffect(() => session?.watchSummary(setSummary), [session]);

  useEffect(() => {
    if (!noticeMessage) return;
    const hide = window.setTimeout(() => setNoticeMessage(null), NOTICE_DURATION_MS);
    return () => window.clearTimeout(hide);
  }, [noticeMessage]);

  useEffect(() => {
    if (!session || !entryMount || layout.entryPlacement === "modal") return;
    session.runTarget(layout.entry, entryMount).catch((error: unknown) => setErrorMessage(describeError(error)));
    return () => session.stopTarget(entryMount);
  }, [session, entryMount, layout]);

  useEffect(() => {
    if (!session || !modalMount || !layout.modalTarget) return;
    session.runTarget(layout.modalTarget, modalMount).catch((error: unknown) => setErrorMessage(describeError(error)));
    return () => session.stopTarget(modalMount);
  }, [session, modalMount, layout]);

  // The elements draw real anchors inside their shadow roots. A link must not take the preview away, and a press
  // on the order action's menu item opens its modal, as it would on the real page.
  function interceptClick(event: React.MouseEvent): void {
    const path = event.nativeEvent.composedPath();
    const link = findFollowedLink(path);
    if (link) {
      event.preventDefault();
      setNoticeMessage(describeDestination(link));
      return;
    }
    if (layout.entryPlacement === "menu-item" && entryMount && path.includes(entryMount) && isPressOnAction(path)) setIsModalOpen(true);
  }

  return (
    <div ref={rootRef} className="host" data-testid="extension-preview-host" data-width={width} data-kind={layout.kind} data-surface={readSurface(layout)} onClickCapture={interceptClick}>
      <style>{HOST_STYLES}</style>
      <HostPage
        layout={layout}
        width={width}
        shopName={standIn.shop.name}
        orderName={standIn.account.order?.name ?? "#1042"}
        orderNumber={standIn.orderConfirmation?.number ?? "1042"}
        summary={summary}
        setEntryMount={setEntryMount}
      />
      {isModalOpen && layout.modalTarget ? <ActionModalLayer mountRef={setModalMount} onClose={closeModal} /> : null}
      {toastMessage ? (
        <div className="toast" role="status">
          {toastMessage}
        </div>
      ) : null}
      {noticeMessage ? (
        <div className="notice" role="status" data-testid="link-notice">
          {noticeMessage}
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
