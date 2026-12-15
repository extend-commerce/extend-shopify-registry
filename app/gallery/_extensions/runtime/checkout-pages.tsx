import { useState } from "react";

import type { SummaryView } from "../apis/summary-source";
import { formatMoney } from "./format-money";
import { type HostWidth, type MountRef, OrderSummary, PlaceholderCard, PlaceholderLines } from "./page-parts";

interface CheckoutPageProps {
  width: HostWidth;
  shopName: string;
  summary: SummaryView | null;
  entryMountRef: MountRef;
}

function SummaryColumn({ width, summary }: { width: HostWidth; summary: SummaryView | null }) {
  const [isOpen, setIsOpen] = useState(false);
  if (!summary) return null;
  if (width === "desktop") return <aside className="summary-column"><OrderSummary view={summary} /></aside>;
  return (
    <aside className="summary-column">
      <button type="button" className="summary-toggle" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        <span>{isOpen ? "Hide order summary" : "Show order summary"}</span>
        <strong>{formatMoney(summary.totalAmount)}</strong>
      </button>
      {isOpen ? <div className="card"><OrderSummary view={summary} /></div> : null}
    </aside>
  );
}

function StoreBar({ shopName }: { shopName: string }) {
  return (
    <header className="bar">
      <span className="shop">{shopName}</span>
    </header>
  );
}

/** A checkout step: the main column with the extension's block, and the order summary beside it, or folded above it on a phone. */
export function CheckoutPage({ width, shopName, summary, entryMountRef }: CheckoutPageProps) {
  return (
    <div data-testid="stand-in-checkout">
      <StoreBar shopName={shopName} />
      <div className="columns">
        {width === "mobile" ? <SummaryColumn width={width} summary={summary} /> : null}
        <main className="main">
          <PlaceholderCard heading="Contact" lineCount={2} />
          <div className="mount" ref={entryMountRef} data-testid="extension-mount" />
          <PlaceholderCard heading="Delivery" lineCount={3} />
          <PlaceholderCard heading="Payment" lineCount={2} />
          <button type="button" className="pay" disabled>Pay now</button>
        </main>
        {width === "desktop" ? <SummaryColumn width={width} summary={summary} /> : null}
      </div>
    </div>
  );
}

/** The thank-you page after payment: the confirmation, the extension's block in the main column and the order summary. */
export function ThankYouPage({ width, shopName, summary, entryMountRef, orderNumber }: CheckoutPageProps & { orderNumber: string }) {
  return (
    <div data-testid="stand-in-thank-you">
      <StoreBar shopName={shopName} />
      <div className="columns">
        {width === "mobile" ? <SummaryColumn width={width} summary={summary} /> : null}
        <main className="main">
          <section className="card">
            <div className="subdued">Confirmation {orderNumber}</div>
            <h1 className="page-heading">Thank you for your order</h1>
            <PlaceholderLines count={2} />
          </section>
          <div className="mount" ref={entryMountRef} data-testid="extension-mount" />
          <PlaceholderCard heading="Customer information" lineCount={4} />
        </main>
        {width === "desktop" ? <SummaryColumn width={width} summary={summary} /> : null}
      </div>
    </div>
  );
}
