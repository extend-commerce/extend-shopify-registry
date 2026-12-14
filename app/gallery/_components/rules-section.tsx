"use client";

// A client component on purpose. React 19.2, which Next 15 bundles, fails hydration when a server-rendered element's
// children arrive late: the retry compares the element with its own first child. Plain props avoid that. Next 16 has the fix.

const ID_COLUMN_WIDTHS = { short: "w-14", long: "w-24" } as const;

/** `idColumn` is the width of the rule ID column: admin IDs (TAB-08) are short, POS IDs (POS-TGT-01) are long. */
export function RulesSection({ rules, idColumn }: { rules: { id: string; text: string }[]; idColumn: keyof typeof ID_COLUMN_WIDTHS }) {
  return (
    <section aria-label="Rules it follows" className="flex flex-col gap-2 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
      <h2 className="text-[0.9375rem] font-(--es-font-weight-bold)">Rules it follows</h2>
      <ul className="flex flex-col gap-1">
        {rules.map((rule) => (
          <li key={rule.id} className="flex gap-3">
            <span className={`${ID_COLUMN_WIDTHS[idColumn]} shrink-0 font-(--es-font-weight-medium) tabular-nums`}>{rule.id}</span>
            <span className="text-(color:--es-text-secondary)">{rule.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
