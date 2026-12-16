import { readKeyBefore } from "../check-design/check-script";
import { type PosCheck, type PosRawFlag } from "./pos-check";

const TOKEN_PREFIXES = /\b(?:shp(?:at|ss|ca)_[A-Za-z0-9]{16,}|sk_live_[A-Za-z0-9]{16,})/g;
const BEARER_TOKEN = /\bBearer\s+[A-Za-z0-9._~+/=-]{20,}/;
const SECRET_NAME = /(?:api[_-]?key|secret|token)$/i;
const LONG_TOKEN_VALUE = /^[A-Za-z0-9._~+/=-]{16,}$/;

const MESSAGE = "This looks like a secret. The extension bundle ships to every POS device.";
const FIX_HINT =
  "Remove it and rotate it, because it is now in the code. Call your app's backend, which keeps the secret, or use the session token.";

function toFlag(offset: number, found: string): PosRawFlag {
  return { ruleId: "POS-TGT-11", offset, found, message: MESSAGE, fixHint: FIX_HINT };
}

function shorten(text: string): string {
  return text.length <= 12 ? text : `${text.slice(0, 8)}...`;
}

export const checkSecrets: PosCheck = {
  ruleId: "POS-TGT-11",
  needsTarget: false,
  run: ({ source, script }): PosRawFlag[] => {
    const prefixFlags = [...source.matchAll(TOKEN_PREFIXES)].map((match) => toFlag(match.index, shorten(match[0])));
    const literalFlags = script.literals.flatMap((literal): PosRawFlag[] => {
      if (BEARER_TOKEN.test(literal.text)) return [toFlag(literal.start, "Bearer ...")];
      const key = readKeyBefore(source, script.code, script.literals, literal);
      if (key === null || !SECRET_NAME.test(key.name) || !LONG_TOKEN_VALUE.test(literal.text)) return [];
      return [toFlag(literal.start, `${key.name}: "${shorten(literal.text)}"`)];
    });
    const flaggedOffsets = new Set(prefixFlags.map((flag) => flag.offset));
    return [...prefixFlags, ...literalFlags.filter((flag) => !flaggedOffsets.has(flag.offset))];
  },
};
