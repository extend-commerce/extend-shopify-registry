"use client";

// A client component on purpose. React 19.2, which Next 15 bundles, fails hydration when a server-rendered element's
// children arrive late: the retry compares the element with its own first child. Plain props avoid that. Next 16 has the fix.

export type KeptException = { ruleId: string; reason: string };

export function NotesSection({ notes, keptExceptions }: { notes: string[]; keptExceptions: KeptException[] }) {
  return (
    <section aria-label="Notes" className="flex flex-col gap-2 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
      <h2 className="text-[0.9375rem] font-(--es-font-weight-bold)">Notes</h2>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
      {keptExceptions.length > 0 && (
        <>
          <h3 className="mt-2 font-(--es-font-weight-bold)">Kept exceptions</h3>
          <ul className="flex list-disc flex-col gap-1 pl-5">
            {keptExceptions.map((exception) => (
              <li key={exception.ruleId}>
                <span className="font-(--es-font-weight-medium)">{exception.ruleId}</span> {exception.reason}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
