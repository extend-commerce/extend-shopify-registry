import { findSecretHits } from "../check-jsx/find-secrets";
import { type PosCheck, type PosRawFlag } from "./pos-check";

const MESSAGE = "This looks like a secret. The extension bundle ships to every POS device.";
const FIX_HINT =
  "Remove it and rotate it, because it is now in the code. Call your app's backend, which keeps the secret, or use the session token.";

export const checkSecrets: PosCheck = {
  ruleId: "POS-TGT-11",
  needsTarget: false,
  run: (context): PosRawFlag[] =>
    findSecretHits(context).map((hit) => ({ ruleId: "POS-TGT-11", offset: hit.offset, found: hit.found, message: MESSAGE, fixHint: FIX_HINT })),
};
