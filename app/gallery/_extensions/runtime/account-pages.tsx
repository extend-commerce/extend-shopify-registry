import { useEffect, useRef, type ReactNode } from "react";

import type { SummaryView } from "../apis/summary-source";
import { ACCOUNT_ACTION_CLOSE_EVENT } from "../elements/account-action-events";
import type { EntryPlacement } from "./host-layout";
import { type MountRef, OrderSummary, PlaceholderCard, PlaceholderLines } from "./page-parts";

interface AccountPageProps {
  shopName: string;
  orderName: string;
  summary: SummaryView | null;
  entryMountRef: MountRef;
}

const SAMPLE_ORDERS = [
  { name: "#1041", date: "November 18", status: "Fulfilled", total: "$74.00" },
  { name: "#1040", date: "October 29", status: "Fulfilled", total: "$112.50" },
] as const;

function AccountShell({ shopName, current, children }: { shopName: string; current: "Orders" | "Profile" | "Your app"; children: ReactNode }) {
  return (
    <div data-testid="stand-in-account">
      <header className="bar">
        <span className="shop">{shopName}</span>
        <nav className="nav" aria-label="Account">
          {["Orders", "Profile", "Your app"].map((label) => (
            <span key={label} aria-current={label === current ? "page" : undefined}>{label}</span>
          ))}
        </nav>
      </header>
      <div className="account">{children}</div>
    </div>
  );
}

function OrderHeading({ orderName }: { orderName: string }) {
  return (
    <div className="heading-row">
      <div className="subdued">Orders</div>
      <h1 className="page-heading">Order {orderName}</h1>
    </div>
  );
}

export function OrderStatusPage({ shopName, orderName, summary, entryMountRef }: AccountPageProps) {
  return (
    <AccountShell shopName={shopName} current="Orders">
      <OrderHeading orderName={orderName} />
      <div className="mount" ref={entryMountRef} data-testid="extension-mount" />
      <section className="card">
        <h2>Items</h2>
        {summary ? <OrderSummary view={summary} /> : <PlaceholderLines count={3} />}
      </section>
      <PlaceholderCard heading="Delivery" lineCount={3} />
    </AccountShell>
  );
}

function OrderRow({ name, date, status, total, actionMountRef }: { name: string; date: string; status: string; total: string; actionMountRef?: MountRef }) {
  return (
    <div className="table-row" data-testid="order-row">
      <strong>{name}</strong>
      <span className="cell-hide-mobile">{date}</span>
      <span className="cell-hide-mobile">{status} / {total}</span>
      <div className="row-action" ref={actionMountRef} data-testid={actionMountRef ? "extension-mount" : undefined} />
    </div>
  );
}

export function OrderListPage({ shopName, orderName, entryMountRef, entryPlacement }: AccountPageProps & { entryPlacement: EntryPlacement }) {
  const isMenuItem = entryPlacement === "menu-item";
  return (
    <AccountShell shopName={shopName} current="Orders">
      <h1 className="page-heading">Orders</h1>
      {isMenuItem ? null : <div className="mount" ref={entryMountRef} data-testid="extension-mount" />}
      <section className="card">
        <div className="table">
          <div className="table-row table-head">
            <span>Order</span>
            <span className="cell-hide-mobile">Date</span>
            <span className="cell-hide-mobile">Payment and total</span>
            <span>Actions</span>
          </div>
          <OrderRow name={orderName} date="December 1" status="Paid" total="$116.00" actionMountRef={isMenuItem ? entryMountRef : undefined} />
          {SAMPLE_ORDERS.map((order) => (
            <OrderRow key={order.name} {...order} />
          ))}
        </div>
      </section>
    </AccountShell>
  );
}

export function ProfilePage({ shopName, entryMountRef }: AccountPageProps) {
  return (
    <AccountShell shopName={shopName} current="Profile">
      <h1 className="page-heading">Profile</h1>
      <PlaceholderCard heading="Contact" lineCount={2} />
      <div className="mount" ref={entryMountRef} data-testid="extension-mount" />
      <PlaceholderCard heading="Addresses" lineCount={3} />
    </AccountShell>
  );
}

export function FullPage({ shopName, entryMountRef }: AccountPageProps) {
  return (
    <AccountShell shopName={shopName} current="Your app">
      <div className="mount" ref={entryMountRef} data-testid="extension-mount" />
    </AccountShell>
  );
}

/** The scrim and dialog an order action's modal draws in. Pressing Escape, the scrim or the action's own close control closes it. */
export function ActionModalLayer({ mountRef, onClose }: { mountRef: MountRef; onClose(): void }) {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") onClose();
    };
    layer.addEventListener(ACCOUNT_ACTION_CLOSE_EVENT, onClose);
    document.addEventListener("keydown", onKey);
    return () => {
      layer.removeEventListener(ACCOUNT_ACTION_CLOSE_EVENT, onClose);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      ref={layerRef}
      className="modal-layer"
      data-testid="action-modal"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div ref={mountRef} />
    </div>
  );
}
