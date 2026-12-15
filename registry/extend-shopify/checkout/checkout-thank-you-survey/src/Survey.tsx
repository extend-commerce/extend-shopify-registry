import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

// A placeholder: replace it with your app's own endpoint. It needs the network_access capability.
const SURVEY_URL = "https://app.example.com/api/survey";
const REQUEST_TIMEOUT_MS = 10_000;
const ANSWERED_KEY_PREFIX = "survey-answered-";
const MAX_COMMENT_LENGTH = 500;
const RATINGS = ["easy", "neutral", "hard"];

type AnswerMemory = "checking" | "open" | "answered";
type SendStatus = "idle" | "sending" | "sent" | "failed" | "unfinished";

class RequestTimeout extends Error {}

export default async () => {
  render(<Extension />, document.body);
};

function isRating(value: string | undefined): value is string {
  return value !== undefined && RATINGS.includes(value);
}

// The event types give `currentTarget` as a plain EventTarget, so the value is read after checking that it is there.
function readChosenValue(event: Event): string | undefined {
  const target = event.currentTarget;
  if (!target || !("values" in target) || !Array.isArray(target.values)) return undefined;
  const [chosen] = target.values;
  return typeof chosen === "string" ? chosen : undefined;
}

function readTypedText(event: Event): string {
  const target = event.currentTarget;
  return target && "value" in target && typeof target.value === "string" ? target.value : "";
}

function withTimeout<Answer>(request: Promise<Answer>): Promise<Answer> {
  return Promise.race([
    request,
    new Promise<never>((_resolve, reject) => setTimeout(() => reject(new RequestTimeout("timeout")), REQUEST_TIMEOUT_MS)),
  ]);
}

// The server answers a repeat for the same order as one answer, so sending again after "didn't finish" is safe.
async function postFeedback(feedback: { orderId: string; rating: string; comment: string }): Promise<boolean> {
  const token = await shopify.sessionToken.get();
  const response = await fetch(SURVEY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(feedback),
  });
  return response.ok;
}

function Extension() {
  const { i18n } = shopify;
  const orderId = shopify.orderConfirmation.value?.order.id;
  const [memory, setMemory] = useState<AnswerMemory>("checking");
  const [rating, setRating] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [isRatingMissing, setIsRatingMissing] = useState(false);
  const [status, setStatus] = useState<SendStatus>("idle");
  const isSending = useRef(false);

  // Storage is not a record of the survey, only a courtesy so the same browser is not asked twice.
  useEffect(() => {
    if (orderId === undefined) return;
    let isCurrent = true;
    shopify.storage.read(`${ANSWERED_KEY_PREFIX}${orderId}`).then(
      (stored) => {
        if (isCurrent) setMemory(stored === true ? "answered" : "open");
      },
      () => {
        if (isCurrent) setMemory("open");
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [orderId]);

  async function rememberAnswer(id: string) {
    try {
      await shopify.storage.write(`${ANSWERED_KEY_PREFIX}${id}`, true);
    } catch (error) {
      console.warn("The answer could not be remembered, so the survey can show again after a reload", error);
    }
  }

  async function send() {
    // A second press while a send runs would send twice. The timeout ends the wait without cancelling the request, and a
    // late answer never reaches this code again, so it cannot replace a newer status.
    if (isSending.current || orderId === undefined) return;
    if (rating === null) {
      setIsRatingMissing(true);
      return;
    }
    setIsRatingMissing(false);
    isSending.current = true;
    setStatus("sending");
    try {
      const isSaved = await withTimeout(postFeedback({ orderId, rating, comment: comment.trim() }));
      if (isSaved) await rememberAnswer(orderId);
      setStatus(isSaved ? "sent" : "failed");
    } catch {
      setStatus("unfinished");
    } finally {
      isSending.current = false;
    }
  }

  // Nothing to say without an order, and nothing more to ask once this browser has answered.
  if (orderId === undefined || memory !== "open") return null;
  if (status === "sent") {
    return (
      <s-banner tone="success" heading={i18n.translate("sent_heading")}>
        {i18n.translate("sent_body")}
      </s-banner>
    );
  }
  return (
    <s-stack gap="base">
      <s-heading>{i18n.translate("heading")}</s-heading>
      {status === "failed" ? <s-banner tone="critical">{i18n.translate("send_failed")}</s-banner> : null}
      {status === "unfinished" ? <s-banner tone="warning">{i18n.translate("send_unfinished")}</s-banner> : null}
      <s-form onSubmit={send}>
        <s-stack gap="base">
          <s-choice-list
            name="rating"
            label={i18n.translate("question")}
            error={isRatingMissing ? i18n.translate("rating_missing") : undefined}
            onChange={(event) => {
              const chosen = readChosenValue(event);
              setRating(isRating(chosen) ? chosen : null);
              setIsRatingMissing(false);
            }}
          >
            {RATINGS.map((value) => (
              <s-choice key={value} value={value}>
                {i18n.translate(`choice_${value}`)}
              </s-choice>
            ))}
          </s-choice-list>
          <s-text-area
            name="comment"
            label={i18n.translate("comment_label")}
            rows={3}
            maxLength={MAX_COMMENT_LENGTH}
            value={comment}
            onInput={(event) => setComment(readTypedText(event))}
          />
          <s-button type="submit" variant="secondary" loading={status === "sending"}>
            {i18n.translate("send")}
          </s-button>
        </s-stack>
      </s-form>
    </s-stack>
  );
}
