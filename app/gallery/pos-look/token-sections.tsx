import { type GuessedRow, groupBy, type TokenRow, type TokenView } from "./calibration-model";

const COLOUR_VALUE = /^(#|rgba?\()/;
const ROW_CLASS = "grid grid-cols-1 gap-x-4 gap-y-1 border-b border-(color:--es-border) py-3 md:grid-cols-[15rem_minmax(0,1fr)]";
const DETAIL_LABEL_CLASS = "text-(color:--es-text-secondary)";

function TokenValue({ value }: { value: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      {COLOUR_VALUE.test(value) ? <span aria-hidden="true" className="inline-block size-4 rounded-sm border border-(color:--es-border)" style={{ background: value }} /> : null}
      <code className="break-all">{value}</code>
    </span>
  );
}

function BasisLabel({ basis }: { basis: TokenView["basis"] }) {
  return <span className={basis === "guessed" ? "font-(--es-font-weight-bold)" : "text-(color:--es-text-secondary)"}>{basis}</span>;
}

function SourceText({ view }: { view: TokenView }) {
  return (
    <>
      {view.sourceUrl ? (
        <a className="text-(color:--es-text-link) break-all fine-hover:underline" href={view.sourceUrl}>
          {view.source.split("/").at(-1)}
        </a>
      ) : (
        <span>{view.source}</span>
      )}
      {view.note ? <span className={DETAIL_LABEL_CLASS}> {view.note}</span> : null}
    </>
  );
}

/** The tokens nobody has measured, at the top of the page: the list a device screenshot has to replace. */
export function GuessedTokensSection({ rows }: { rows: readonly GuessedRow[] }) {
  return (
    <section aria-labelledby="guessed-heading" className="flex flex-col gap-4">
      <h2 id="guessed-heading" className="text-[1.125rem] font-(--es-font-weight-bold)">
        Guessed tokens ({rows.length})
      </h2>
      <p className="max-w-[60rem] text-(color:--es-text-secondary)">
        Nobody has measured these. Each is a guess from neighboring values or a borrowed color, and a device screenshot would replace it. Under each name you see what the token controls, its value, and what the guess rests on.
      </p>
      {groupBy(rows, (row) => row.group).map(({ group, items }) => (
        <div key={group} className="flex flex-col">
          <h3 className="border-b border-(color:--es-border) pb-1 font-(--es-font-weight-bold)">
            {group} ({items.length})
          </h3>
          <ul className="m-0 flex list-none flex-col p-0" data-testid="guessed-tokens">
            {items.map((row) => (
              <li key={row.name} data-token={row.name} className={ROW_CLASS}>
                <code className="break-all">{row.name}</code>
                <div className="flex flex-col gap-1">
                  <span>{row.role}</span>
                  {row.entries.map((entry) => (
                    <span key={entry.modes} className="flex flex-wrap gap-x-3">
                      <span className={DETAIL_LABEL_CLASS}>{entry.modes}:</span>
                      <TokenValue value={entry.value} />
                      <span className={DETAIL_LABEL_CLASS}>{entry.source}</span>
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function ModeValue({ label, view }: { label: string; view: TokenView }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-3">
      <span className={DETAIL_LABEL_CLASS}>{label}:</span>
      <TokenValue value={view.value} />
      <BasisLabel basis={view.basis} />
      <SourceText view={view} />
    </span>
  );
}

/** Every token with its basis. A token that dark mode changes shows both values. */
export function AllTokensSection({ rows }: { rows: readonly TokenRow[] }) {
  return (
    <section aria-labelledby="all-tokens-heading" className="flex flex-col gap-4">
      <h2 id="all-tokens-heading" className="text-[1.125rem] font-(--es-font-weight-bold)">
        Every token ({rows.length})
      </h2>
      <p className="max-w-[60rem] text-(color:--es-text-secondary)">
        The basis is measured (read from a Shopify screenshot, linked), guessed (nobody measured it) or device (read from a device screenshot, none yet). A token that reads differently in dark mode shows both values.
      </p>
      {groupBy(rows, (row) => row.group).map(({ group, items }) => (
        <div key={group} className="flex flex-col">
          <h3 className="border-b border-(color:--es-border) pb-1 font-(--es-font-weight-bold)">
            {group} ({items.length})
          </h3>
          <ul className="m-0 flex list-none flex-col p-0">
            {items.map((row) => (
              <li key={row.name} data-token={row.name} className={ROW_CLASS}>
                <code className="break-all">{row.name}</code>
                <div className="flex flex-col gap-1">
                  <ModeValue label={row.dark ? "light" : "light and dark"} view={row.light} />
                  {row.dark ? <ModeValue label="dark" view={row.dark} /> : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
