import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useRef, useState } from "preact/hooks";

const NOTE_MAX_LENGTH = 300;
const WRITE_TIMEOUT_MS = 10_000;

type SaveStatus = "idle" | "saving" | "unfinished";

export default async () => {
  render(<Extension />, document.body);
};

// A request cannot be cancelled, so a timeout only stops the wait. The write may still land afterwards.
function withTimeout<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The write timed out")), WRITE_TIMEOUT_MS);
    request.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

// The event's target is a plain EventTarget, so look for the member before reading it.
function readValue(target: EventTarget | null): string {
  return target !== null && "value" in target && typeof target.value === "string" ? target.value : "";
}

/** `onLateLanding` runs when a write that timed out lands after all, because that write can now overwrite a newer note. */
async function writeNote(note: string, onLateLanding: () => void): Promise<"saved" | "unfinished"> {
  // The API clears a note with removeNote. An empty string is not a way to clear it.
  const request = note === "" ? shopify.applyNoteChange({ type: "removeNote" }) : shopify.applyNoteChange({ type: "updateNote", note });
  try {
    const result = await withTimeout(request);
    return result.type === "error" ? "unfinished" : "saved";
  } catch {
    request.then(
      (result) => {
        if (result.type !== "error") onLateLanding();
      },
      // A write that fails late changed nothing, and the buyer was already told it did not finish.
      () => undefined,
    );
    return "unfinished";
  }
}

function Extension() {
  const { i18n } = shopify;
  // The note on the checkout is the truth. What the buyer sees as saved always comes from it, never from a write's answer.
  const savedNote = shopify.note.value ?? "";
  const { canUpdateNote } = shopify.instructions.value.notes;
  const [typedNote, setTypedNote] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<SaveStatus>("idle");
  // The note the buyer asked to save last. It tells a write that lands late from a newer one.
  const requestedNote = useRef<string | undefined>(undefined);

  // Instructions say whether this checkout takes a note. A buyer who cannot change it gets no field.
  if (!canUpdateNote) return null;

  const draft = typedNote ?? savedNote;
  const isSaved = draft.trim() === savedNote;

  // A write that timed out landed late, so the checkout may now hold an older note. The note asked for last goes out
  // again, and the field shows it while it does.
  function saveRequestedNoteAgain(landedNote: string) {
    const note = requestedNote.current;
    if (note === undefined || note === landedNote) return;
    setTypedNote((current) => current ?? note);
    void saveDraft(note);
  }

  async function saveDraft(draftToSave: string) {
    const note = draftToSave.trim();
    requestedNote.current = note;
    setStatus("saving");
    const outcome = await writeNote(note, () => saveRequestedNoteAgain(note));
    setStatus(outcome === "saved" ? "idle" : "unfinished");
    // Words typed while the write ran stay in the field. They are a new change that still needs saving.
    if (outcome === "saved") setTypedNote((current) => (current === draftToSave ? undefined : current));
  }

  return (
    <s-stack gap="base">
      <s-text-area
        label={i18n.translate("note_label")}
        placeholder={i18n.translate("note_placeholder")}
        rows={3}
        maxLength={NOTE_MAX_LENGTH}
        value={draft}
        error={status === "unfinished" && !isSaved ? i18n.translate("save_unfinished") : undefined}
        onInput={(event) => setTypedNote(readValue(event.currentTarget))}
      />
      <s-stack direction="inline" gap="base" alignItems="center">
        <s-button variant="secondary" loading={status === "saving"} disabled={isSaved} onClick={() => saveDraft(draft)}>
          {i18n.translate(status === "saving" ? "saving" : "save")}
        </s-button>
        <s-box accessibilityRole="status">{isSaved && savedNote !== "" ? <s-text color="subdued">{i18n.translate("saved")}</s-text> : null}</s-box>
      </s-stack>
    </s-stack>
  );
}
