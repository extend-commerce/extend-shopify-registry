import { useCallback, useEffect, useRef, useState } from "react";

export type FormValue = string | boolean | string[];

export type FormValues = Record<string, FormValue>;

export type FieldErrors<TValues extends FormValues> = Partial<Record<keyof TValues, string>>;

export type SaveBarFormOptions<TValues extends FormValues> = {
  /** The id of the `ui-save-bar` element that renders this form's Save and Discard buttons. */
  saveBarId: string;
  /** The values the form opens with. Give the form a `key` so it starts over when another record loads. */
  savedValues: TValues;
  /**
   * Values the form opens with when they are not the saved ones, like a draft that has not been
   * created yet. The save bar shows from the start, and Discard goes back to `savedValues`.
   */
  initialValues?: TValues;
  /** Pure. Returns a message for every invalid field. The form shows it once the merchant has left the field. */
  validate: (values: TValues) => FieldErrors<TValues>;
  /** Saves to your backend. Reject when the save fails. The form keeps the values and the save bar. */
  onSave: (values: TValues) => Promise<void>;
};

export type FieldRegistrar = (element: HTMLElement | null) => void;

export type SaveBarForm<TValues extends FormValues> = {
  values: TValues;
  /** Only the errors of fields the merchant has left, or every error after a failed save. */
  errors: FieldErrors<TValues>;
  isSaving: boolean;
  hasSaveFailed: boolean;
  setValue: <TName extends keyof TValues>(name: TName, value: TValues[TName]) => void;
  markTouched: (name: keyof TValues) => void;
  /** Pass the result as `fieldRef` to a form field, so a failed validation can move focus to it. */
  registerField: (name: keyof TValues) => FieldRegistrar;
  save: () => Promise<void>;
  discard: () => void;
};

function areValueEntriesEqual(first: FormValue, second: FormValue): boolean {
  if (Array.isArray(first) && Array.isArray(second)) {
    return first.length === second.length && first.every((entry, index) => entry === second[index]);
  }
  return first === second;
}

export function areValuesEqual<TValues extends FormValues>(first: TValues, second: TValues): boolean {
  return Object.keys(first).every((name) => areValueEntriesEqual(first[name], second[name]));
}

export function pickVisibleErrors<TValues extends FormValues>(
  errors: FieldErrors<TValues>,
  touchedNames: readonly (keyof TValues)[],
): FieldErrors<TValues> {
  const visibleErrors: FieldErrors<TValues> = {};
  for (const name of touchedNames) {
    const message = errors[name];
    if (message !== undefined) visibleErrors[name] = message;
  }
  return visibleErrors;
}

export function sortByDocumentOrder(elements: HTMLElement[]): HTMLElement[] {
  return [...elements].sort((first, second) =>
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
}

/**
 * Holds a settings or details form that saves through the App Bridge save bar. The save bar shows
 * while the values differ from the saved ones. It is the only way to save: there is no auto-save.
 * Uses `ui-save-bar` and `shopify.saveBar`, not `data-save-bar`: a controlled React form with an
 * async save needs the bar to stay up when a save fails, and `data-save-bar` hides it on submit.
 */
export function useSaveBarForm<TValues extends FormValues>({
  saveBarId,
  savedValues,
  initialValues,
  validate,
  onSave,
}: SaveBarFormOptions<TValues>): SaveBarForm<TValues> {
  const [lastSavedValues, setLastSavedValues] = useState(savedValues);
  const [values, setValues] = useState(initialValues ?? savedValues);
  const [touchedNames, setTouchedNames] = useState<(keyof TValues)[]>([]);
  const [hasTriedToSave, setHasTriedToSave] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const [invalidSaveCount, setInvalidSaveCount] = useState(0);
  const fieldElements = useRef(new Map<keyof TValues, HTMLElement>());
  const fieldRegistrars = useRef(new Map<keyof TValues, FieldRegistrar>());
  // A ref, because a second click can arrive before the render that sets `isSaving`.
  const isSaveRunning = useRef(false);

  const isDirty = !areValuesEqual(values, lastSavedValues);
  const allErrors = validate(values);

  useEffect(() => {
    const request = isDirty ? shopify.saveBar.show(saveBarId) : shopify.saveBar.hide(saveBarId);
    // The save bar is the only way to save, so a refusal must not pass silently. There is no logger in app code.
    Promise.resolve(request).catch((error: unknown) => {
      console.error(`The save bar "${saveBarId}" could not be ${isDirty ? "shown" : "hidden"}.`, error);
    });
  }, [isDirty, saveBarId]);

  const latestErrors = useRef(allErrors);
  useEffect(() => {
    latestErrors.current = allErrors;
  });

  // Runs after the render that shows the errors, so the field is already described by its error
  // when it takes focus and a screen reader announces both together.
  useEffect(() => {
    if (invalidSaveCount === 0) return;
    const invalidElements = [...fieldElements.current]
      .filter(([name]) => latestErrors.current[name] !== undefined)
      .map(([, element]) => element);
    sortByDocumentOrder(invalidElements)[0]?.focus();
  }, [invalidSaveCount]);

  const registerField = useCallback((name: keyof TValues): FieldRegistrar => {
    const existingRegistrar = fieldRegistrars.current.get(name);
    if (existingRegistrar) return existingRegistrar;
    const registrar: FieldRegistrar = (element) => {
      if (element) fieldElements.current.set(name, element);
      else fieldElements.current.delete(name);
    };
    fieldRegistrars.current.set(name, registrar);
    return registrar;
  }, []);

  const setValue = useCallback(<TName extends keyof TValues>(name: TName, value: TValues[TName]) => {
    setValues((current) => ({ ...current, [name]: value }));
  }, []);

  const markTouched = useCallback((name: keyof TValues) => {
    setTouchedNames((current) => (current.includes(name) ? current : [...current, name]));
  }, []);

  async function save(): Promise<void> {
    if (isSaveRunning.current) return;
    if (Object.keys(allErrors).length > 0) {
      setHasTriedToSave(true);
      setInvalidSaveCount((count) => count + 1);
      return;
    }
    isSaveRunning.current = true;
    setIsSaving(true);
    setHasSaveFailed(false);
    try {
      await onSave(values);
      setLastSavedValues(values);
    } catch {
      // onSave owns the reason and its logging. The form only has to keep the values and the save bar.
      setHasSaveFailed(true);
    } finally {
      isSaveRunning.current = false;
      setIsSaving(false);
    }
  }

  function discard(): void {
    setValues(lastSavedValues);
    setTouchedNames([]);
    setHasTriedToSave(false);
    setHasSaveFailed(false);
  }

  return {
    values,
    errors: hasTriedToSave ? allErrors : pickVisibleErrors(allErrors, touchedNames),
    isSaving,
    hasSaveFailed,
    setValue,
    markTouched,
    registerField,
    save,
    discard,
  };
}
