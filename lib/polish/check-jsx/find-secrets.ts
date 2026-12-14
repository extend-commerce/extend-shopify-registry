import { readKeyBefore } from "../check-design/check-script";
import { type ScriptScan } from "../check-design/scan-script";

const TOKEN_PREFIXES = /\b(?:shp(?:at|ss|ca)_[A-Za-z0-9]{16,}|sk_live_[A-Za-z0-9]{16,})/g;
const BEARER_TOKEN = /\bBearer\s+[A-Za-z0-9._~+/=-]{20,}/;
const SECRET_NAME = /(?:api[_-]?key|secret|token)$/i;
const LONG_TOKEN_VALUE = /^[A-Za-z0-9._~+/=-]{16,}$/;

export type SecretHit = { offset: number; found: string };

function shorten(text: string): string {
  return text.length <= 12 ? text : `${text.slice(0, 8)}...`;
}

/** Finds token prefixes, bearer tokens and long values kept under a key named like a secret. */
export function findSecretHits({ source, script }: { source: string; script: ScriptScan }): SecretHit[] {
  const prefixHits = [...source.matchAll(TOKEN_PREFIXES)].map((match) => ({ offset: match.index, found: shorten(match[0]) }));
  const literalHits = script.literals.flatMap((literal): SecretHit[] => {
    if (BEARER_TOKEN.test(literal.text)) return [{ offset: literal.start, found: "Bearer ..." }];
    const key = readKeyBefore(source, script.code, script.literals, literal);
    if (key === null || !SECRET_NAME.test(key.name) || !LONG_TOKEN_VALUE.test(literal.text)) return [];
    return [{ offset: literal.start, found: `${key.name}: "${shorten(literal.text)}"` }];
  });
  const prefixOffsets = new Set(prefixHits.map((hit) => hit.offset));
  return [...prefixHits, ...literalHits.filter((hit) => !prefixOffsets.has(hit.offset))];
}
