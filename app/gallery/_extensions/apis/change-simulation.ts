import { waitFor } from "../../_pos/apis/fetch-stand-in";
import type { ChangeOutcome } from "./cart-model";
import type { ChangeBehaviour } from "./extension-stand-in-settings";

/** What every `shopify.apply...Change` resolves with. Shopify does not throw for a refused change: it resolves with `type: "error"`. */
export type WriteAnswer = { type: "success" } | { type: "error"; message: string };

export interface WriteRequest {
  /** What the scenario asked this kind of write to do. */
  behaviour: ChangeBehaviour | undefined;
  /** The instruction that gates the write. A write the instructions refuse changes nothing and answers at once. */
  instruction: { path: string; isAllowed: boolean };
  /** Applies the change to the stand-in's signals. It runs after any delay, so a slow write lands late. */
  apply(): ChangeOutcome<void>;
}

export const APPLIED: ChangeOutcome<void> = { outcome: "applied", value: undefined };

/**
 * Runs one write the way the scenario says: refused by an instruction, slow, failing, or applied. The messages are
 * the developer-facing text Shopify's `message` carries, which an extension must never show a buyer.
 */
export async function runWrite({ behaviour, instruction, apply }: WriteRequest): Promise<WriteAnswer> {
  if (!instruction.isAllowed) return { type: "error", message: `shopify.instructions.value.${instruction.path} is false, so the change was refused.` };
  if (behaviour?.delayMs) await waitFor(behaviour.delayMs);
  if (behaviour?.failureMessage !== undefined) return { type: "error", message: behaviour.failureMessage };
  const outcome = apply();
  return outcome.outcome === "applied" ? { type: "success" } : { type: "error", message: outcome.message };
}
