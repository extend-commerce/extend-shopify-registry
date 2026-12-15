import type { SummaryView } from "../apis/summary-source";
import { formatMoney } from "./format-money";

export type MountRef = (element: HTMLDivElement | null) => void;
export type HostWidth = "desktop" | "mobile";

const PLACEHOLDER_WIDTHS = ["ph-long", "ph-medium", "ph-short"] as const;

/** Grey lines that stand in for text the preview does not draw. */
export function PlaceholderLines({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_unused, index) => (
        <div key={index} className={`ph ${PLACEHOLDER_WIDTHS[index % PLACEHOLDER_WIDTHS.length]}`} aria-hidden="true" />
      ))}
    </>
  );
}

export function PlaceholderCard({ heading, lineCount }: { heading: string; lineCount: number }) {
  return (
    <section className="card">
      <h2>{heading}</h2>
      <PlaceholderLines count={lineCount} />
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="summary-row">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

/** The order summary of the stand-in page. It reads what the stand-in's signals say, so a cart change shows here. */
export function OrderSummary({ view }: { view: SummaryView }) {
  return (
    <div className="summary" data-testid="order-summary">
      {view.lines.map((line) => (
        <div key={line.id} className="summary-line" data-testid="summary-line">
          <div className="thumbnail" aria-hidden="true">
            <span className="quantity">{line.quantity}</span>
          </div>
          <div className="summary-title">
            <div>{line.title}</div>
            {line.subtitle ? <div className="summary-subtitle">{line.subtitle}</div> : null}
          </div>
          <span>{formatMoney(line.totalAmount)}</span>
        </div>
      ))}
      <SummaryRow label="Subtotal" value={formatMoney(view.subtotalAmount)} />
      {view.discounts.map((discount) => (
        <SummaryRow key={discount.label} label={`Discount ${discount.label}`} value={`-${formatMoney(discount.amount)}`} />
      ))}
      <SummaryRow label="Shipping" value={view.totalShippingAmount ? formatMoney(view.totalShippingAmount) : "Calculated at the next step"} />
      {view.totalTaxAmount ? <SummaryRow label="Estimated taxes" value={formatMoney(view.totalTaxAmount)} /> : null}
      <div className="summary-row summary-total" data-testid="summary-total">
        <span>Total</span>
        <span>{formatMoney(view.totalAmount)}</span>
      </div>
    </div>
  );
}
