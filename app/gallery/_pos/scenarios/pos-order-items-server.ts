import { z } from "zod";

import type { BackendAnswer, BackendRequest, BackendStandIn, GraphqlFixture, GraphqlRequest, GraphqlServer } from "../apis/fetch-stand-in";
import { PREVIEW_SESSION_TOKEN } from "../apis/stand-in-settings";

/** What a gallery state can change about the invented order that answers the pos-order-items-action template. */
export interface OrderItemsServerOptions {
  /** How many lines the order has. The default order has the six lines the native screen draws and one refunded line. */
  lineCount?: number;
  /** Gives every line name the length of a long catalogue title. */
  hasLongNames?: boolean;
  /** Every unit on the order is refunded, so no line has anything left to send. */
  isFullyRefunded?: boolean;
}

/** What a gallery state can change about the invented app backend that takes the repair request. */
export interface RepairBackendOptions {
  /** The numbers of the lines (1 is the first) that the backend refuses, each with a reason. */
  refusedLineNumbers?: readonly number[];
  /** Answers every request with this error status and message instead of reading it. */
  failure?: { status: number; message: string };
  /** Wait before answering, in milliseconds. */
  delayMs?: number;
}

export const REPAIR_REQUESTS_URL = "https://your-app.example.com/api/repair-requests";

const LINE_GID_PREFIX = "gid://shopify/LineItem/";
const CURSOR_PREFIX = "offset:";
const MAX_NOTE_LENGTH = 200;

const DEFAULT_LINES: readonly { name: string; quantity: number }[] = [
  { name: "Wool overcoat, charcoal / M", quantity: 1 },
  { name: "Leather ankle boots, tan / 42", quantity: 1 },
  { name: "Canvas tote, natural", quantity: 3 },
  { name: "Merino scarf, oat", quantity: 2 },
  { name: "Zip hoodie, forest / L", quantity: 1 },
  { name: "Linen shirt, white / S", quantity: 1 },
  { name: "Silk scarf, rust", quantity: 0 },
];
const ADJECTIVES = ["Waxed", "Brushed", "Quilted", "Knitted", "Pleated", "Ribbed", "Washed", "Tailored"];
const NOUNS = ["jacket", "trousers", "boots", "backpack", "gloves", "cardigan", "belt", "cap"];
const LONG_NAME_SUFFIX = "limited edition with hand-stitched lining, detachable hood and a lifetime repair promise, size extra large / colour midnight indigo";
const REFUSAL_REASONS = ["This brand’s repairs are paused until January", "The warranty on this item has ended"];

interface InventedLine {
  number: number;
  name: string;
  currentQuantity: number;
}

function inventLine(number: number, options: OrderItemsServerOptions): InventedLine {
  const known = DEFAULT_LINES[number - 1];
  const base = known?.name ?? `${ADJECTIVES[number % ADJECTIVES.length]} ${NOUNS[Math.floor(number / ADJECTIVES.length) % NOUNS.length]} ${String(number).padStart(3, "0")}`;
  const name = options.hasLongNames ? `${base}, ${LONG_NAME_SUFFIX}` : base;
  const quantity = known?.quantity ?? (number % 3) + 1;
  return { number, name, currentQuantity: options.isFullyRefunded ? 0 : quantity };
}

function listLines(options: OrderItemsServerOptions): InventedLine[] {
  const count = options.lineCount ?? DEFAULT_LINES.length;
  return Array.from({ length: count }, (_, index) => inventLine(index + 1, options));
}

function toLineGid(number: number): string {
  return `${LINE_GID_PREFIX}${number}`;
}

function readLineNumber(lineItemId: string): number {
  return Number(lineItemId.slice(LINE_GID_PREFIX.length));
}

function readVariable(variables: unknown, name: string): unknown {
  return typeof variables === "object" && variables !== null ? Reflect.get(variables, name) : undefined;
}

function answerOrderLines({ variables }: GraphqlRequest, options: OrderItemsServerOptions): GraphqlFixture {
  const pageSize = readVariable(variables, "first");
  const after = readVariable(variables, "after");
  const offset = typeof after === "string" && after.startsWith(CURSOR_PREFIX) ? Number(after.slice(CURSOR_PREFIX.length)) : 0;
  if (typeof pageSize !== "number" || pageSize < 1 || Number.isNaN(offset)) return { errors: [{ message: "Variable $first or $after is not valid." }] };
  const lines = listLines(options);
  const page = lines.slice(offset, offset + pageSize);
  const nextOffset = offset + page.length;
  const hasNextPage = nextOffset < lines.length;
  const nodes = page.map((line) => ({ id: toLineGid(line.number), name: line.name, currentQuantity: line.currentQuantity }));
  return { data: { order: { lineItems: { nodes, pageInfo: { hasNextPage, endCursor: hasNextPage ? `${CURSOR_PREFIX}${nextOffset}` : null } } } } };
}

/** The lines the native order screen draws behind the modal: the ones with units left, named as the order has them. */
export function listNativeOrderLines(): { title: string; detail: string }[] {
  return DEFAULT_LINES.filter((line) => line.quantity > 0).map((line) => ({ title: line.name, detail: `Quantity ${line.quantity}` }));
}

export function createOrderLinesServer(options: OrderItemsServerOptions = {}): GraphqlServer {
  return (request) => (request.operationName === "OrderLines" ? answerOrderLines(request, options) : undefined);
}

const repairBodySchema = z.object({
  orderId: z.string().startsWith("gid://shopify/Order/"),
  note: z.string().trim().min(1).max(MAX_NOTE_LENGTH),
  items: z.array(z.object({ lineItemId: z.string().startsWith(LINE_GID_PREFIX), quantity: z.number().int().min(1) })).min(1),
});

function answerError(status: number, message: string): BackendAnswer {
  return { status, body: { error: message } };
}

/**
 * An invented app backend. It checks what a real one must check: the session token and the idempotency key, and it
 * answers the same key with the same answer, so a retry cannot create the request twice.
 */
export function createRepairBackend(options: RepairBackendOptions = {}): BackendStandIn {
  const answers = new Map<string, { fingerprint: string; answer: BackendAnswer }>();
  let nextRequestNumber = 1001;

  function answerRequest(request: BackendRequest): BackendAnswer {
    if (request.headers.authorization !== `Bearer ${PREVIEW_SESSION_TOKEN}`) return answerError(401, "The session token is missing or not valid.");
    const key = request.headers["idempotency-key"];
    if (!key) return answerError(400, "Send an Idempotency-Key header.");
    if (options.failure) return answerError(options.failure.status, options.failure.message);
    const parsed = repairBodySchema.safeParse(request.body);
    if (!parsed.success) return answerError(400, "The request needs an order, a note and at least one item.");
    const fingerprint = JSON.stringify(parsed.data);
    const stored = answers.get(key);
    if (stored) return stored.fingerprint === fingerprint ? stored.answer : answerError(409, "This idempotency key was used for a different request.");
    const refusedNumbers = options.refusedLineNumbers ?? [];
    const accepted = parsed.data.items.filter((item) => !refusedNumbers.includes(readLineNumber(item.lineItemId)));
    const refused = parsed.data.items
      .filter((item) => refusedNumbers.includes(readLineNumber(item.lineItemId)))
      .map((item, index) => ({ lineItemId: item.lineItemId, reason: REFUSAL_REASONS[index % REFUSAL_REASONS.length] }));
    const requestId = accepted.length > 0 ? `RR-${nextRequestNumber++}` : null;
    const answer: BackendAnswer = { status: 200, body: { requestId, accepted: accepted.map((item) => ({ lineItemId: item.lineItemId })), refused } };
    answers.set(key, { fingerprint, answer });
    return answer;
  }

  return { url: REPAIR_REQUESTS_URL, answer: (request) => ({ ...answerRequest(request), delayMs: options.delayMs }) };
}
