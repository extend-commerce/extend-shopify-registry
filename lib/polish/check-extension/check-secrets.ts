import { findSecretHits } from "../check-jsx/find-secrets";
import { BOTH_SURFACES, createFlag, type ExtensionCheck } from "./extension-check";

export const checkSecrets: ExtensionCheck = {
  ruleId: "EXT-PRV-09",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: (context) =>
    findSecretHits(context).map((hit) =>
      createFlag(
        "EXT-PRV-09",
        hit.offset,
        hit.found,
        "This looks like a secret. The extension bundle runs in the buyer's browser, so anyone can read it.",
        "Remove it and rotate it, because it is now in the code. Call your app's backend, which keeps the secret, or use the session token.",
      ),
    ),
};
