import { useEffect, useRef } from "react";

// The App Bridge save bar for a form from useSaveBarForm. The admin renders Save and Discard itself:
// the primary button receives the Save click and the plain one the Discard click.
export function SaveBar({
  id,
  isSaving,
  onSave,
  onDiscard,
}: {
  id: string;
  isSaving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  const saveButtonRef = useRef<HTMLButtonElement>(null);

  // React leaves `loading` off a <button>, so set the attribute App Bridge reads ourselves.
  useEffect(() => {
    saveButtonRef.current?.toggleAttribute("loading", isSaving);
  }, [isSaving]);

  return (
    <ui-save-bar id={id}>
      <button ref={saveButtonRef} variant="primary" onClick={onSave}>
        Save
      </button>
      <button onClick={onDiscard}>Discard</button>
    </ui-save-bar>
  );
}
