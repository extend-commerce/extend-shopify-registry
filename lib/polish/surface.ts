import { z } from "zod";

export const SURFACES = ["admin", "pos", "checkout", "customer-account"] as const;

export type Surface = (typeof SURFACES)[number];

/** The old name for `admin` that list_templates accepted before surfaces. It is only read, never printed. */
export const LEGACY_ADMIN_SURFACE = "admin app page";

export const SURFACE_INPUTS = [...SURFACES, LEGACY_ADMIN_SURFACE] as const;

export type SurfaceInput = (typeof SURFACE_INPUTS)[number];

export const surfaceInputSchema = z
  .enum(SURFACE_INPUTS)
  .optional()
  .describe(
    'The Shopify surface the answer is for: "admin" (the default), "pos", "checkout", "customer-account", or "admin app page", an old name for "admin".',
  );

export const OMITTED_SURFACE_FOOTER =
  'No surface given, so this is the admin answer. For POS, pass surface "pos". For checkout, pass surface "checkout". For customer accounts, pass surface "customer-account".';

export function resolveSurface(input: SurfaceInput | undefined): Surface {
  if (input === undefined || input === LEGACY_ADMIN_SURFACE) return "admin";
  return input;
}

export function describeMissingForSurface(thing: string, surface: Surface): string {
  return `No ${thing} for the ${surface} surface yet. Pass surface "admin" for the admin ones.\n`;
}

/**
 * Builds an answer for the asked surface and frames it. An explicit admin answer, or the legacy alias,
 * is the body untouched, so admin answers stay byte for byte the same. Any other surface starts with a
 * `Surface:` line. An answer to a call with no surface ends with a footer, so an agent that forgot the
 * parameter notices it got admin rules. The body must end with one newline.
 */
export function answerForSurface(
  input: SurfaceInput | undefined,
  buildBody: (surface: Surface) => string,
  options: { omittedSurfaceSection?: string } = {},
): string {
  const surface = resolveSurface(input);
  const body = buildBody(surface);
  if (surface !== "admin") return `Surface: ${surface}\n\n${body}`;
  if (input !== undefined) return body;
  return `${body}${options.omittedSurfaceSection ?? ""}\n${OMITTED_SURFACE_FOOTER}\n`;
}
