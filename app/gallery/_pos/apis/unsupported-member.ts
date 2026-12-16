/**
 * A stand-in method that no phase-two template needs. Calling it throws, so a template that reaches for it
 * fails in the preview instead of quietly doing nothing.
 */
export function unsupportedMember(path: string): () => never {
  return () => {
    throw new Error(`${path} is not drawn by the Polish preview. Check it on a device.`);
  };
}
