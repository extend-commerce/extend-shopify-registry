import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useState } from "preact/hooks";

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

function Extension() {
  const { i18n } = shopify;
  // The note on the checkout is the truth. What the buyer sees as saved always comes from it, never from a write's answer.
  const savedNote = shopify.note.value ?? "";
  const { canUpdateNote } = shopify.instructions.value.notes;
  const [typedNote, setTypedNote] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<SaveStatus>("idle");

  // Instructions say whether this checkout takes a note. A buyer who cannot change it gets no field.
  if (!canUpdateNote) return null;

  const draft = typedNote ?? savedNote;
  const noteToSave = draft.trim();
  const isSaved = noteToSave === savedNote;

  async function saveNote() {
    const sentDraft = draft;
    setStatus("saving");
    try {
      // The API clears a note with removeNote. An empty string is not a way to clear it.
      const result = await withTimeout(
        noteToSave === "" ? shopify.applyNoteChange({ type: "removeNote" }) : shopify.applyNoteChange({ type: "updateNote", note: noteToSave }),
      );
      setStatus(result.type === "error" ? "unfinished" : "idle");
      // Words typed while the write ran stay in the field. They are a new change that still needs saving.
      if (result.type === "success") setTypedNote((current) => (current === sentDraft ? undefined : current));
    } catch {
      setStatus("unfinished");
    }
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
        <s-button variant="secondary" loading={status === "saving"} disabled={isSaved} onClick={saveNote}>
          {i18n.translate(status === "saving" ? "saving" : "save")}
        </s-button>
        <s-box accessibilityRole="status">{isSaved && savedNote !== "" ? <s-text color="subdued">{i18n.translate("saved")}</s-text> : null}</s-box>
      </s-stack>
    </s-stack>
  );
}
