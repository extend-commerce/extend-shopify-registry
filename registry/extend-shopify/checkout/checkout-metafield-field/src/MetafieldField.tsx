import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useRef, useState } from "preact/hooks";

const GIFT_RECEIPT = { namespace: "$app", key: "gift_receipt", type: "boolean" } as const;
const WRITE_TIMEOUT_MS = 10_000;

type SaveStatus = "idle" | "saving" | "unfinished";

export default async () => {
  render(<Extension />, document.body);
};

// A request cannot be cancelled, so a timeout only stops the wait. The write may still land afterwards.
function withTimeout<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The write timed out")), WRITE_TIMEOUT_MS);
    request.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

// The cart's metafield is the truth. Anything the page last asked for is only a guess until checkout holds it.
function readSavedChoice(): boolean {
  const entry = shopify.appMetafields.value.find(
    ({ target, metafield }) => target.type === "cart" && metafield.namespace === GIFT_RECEIPT.namespace && metafield.key === GIFT_RECEIPT.key,
  );
  return entry?.metafield.value === "true";
}

// The event's target is a plain EventTarget, so look for the member before reading it.
function readChecked(target: EventTarget | null): boolean {
  return target !== null && "checked" in target && target.checked === true;
}

async function writeChoice(choice: boolean): Promise<"saved" | "unfinished"> {
  try {
    const result = await withTimeout(
      shopify.applyMetafieldChange({
        type: "updateCartMetafield",
        metafield: { namespace: GIFT_RECEIPT.namespace, key: GIFT_RECEIPT.key, type: GIFT_RECEIPT.type, value: String(choice) },
      }),
    );
    return result.type === "error" ? "unfinished" : "saved";
  } catch {
    return "unfinished";
  }
}

function Extension() {
  const { i18n } = shopify;
  const { canSetCartMetafields } = shopify.instructions.value.metafields;
  const savedChoice = readSavedChoice();
  const [pendingChoice, setPendingChoice] = useState(savedChoice);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [failedChoice, setFailedChoice] = useState<boolean | undefined>(undefined);
  const latestChoice = useRef<boolean | undefined>(undefined);
  const isWriting = useRef(false);

  // Instructions say whether this checkout takes cart metafields. A buyer who cannot change it gets no switch.
  if (!canSetCartMetafields) return null;

  // Writes run one after another, so an older answer can never land after a newer choice. A choice made while a write
  // runs is not lost: the loop sends it as soon as the running write ends.
  async function sendChoices(lastSentChoice: boolean) {
    isWriting.current = true;
    setStatus("saving");
    let sentChoice = lastSentChoice;
    try {
      while (latestChoice.current !== undefined && latestChoice.current !== sentChoice) {
        const choice = latestChoice.current;
        if ((await writeChoice(choice)) === "unfinished") {
          // The control goes back to what checkout holds. The choices made since are dropped with the failed one.
          latestChoice.current = undefined;
          setFailedChoice(choice);
          setStatus("unfinished");
          return;
        }
        sentChoice = choice;
      }
      setFailedChoice(undefined);
      setStatus("idle");
    } finally {
      isWriting.current = false;
    }
  }

  function chooseGiftReceipt(choice: boolean) {
    latestChoice.current = choice;
    setPendingChoice(choice);
    if (!isWriting.current) void sendChoices(readSavedChoice());
  }

  // While a write runs the switch shows what the buyer chose last. Otherwise it shows what checkout holds.
  const shownChoice = status === "saving" ? pendingChoice : savedChoice;
  // A write that timed out may still land. The notice goes away on its own once checkout holds that choice.
  const hasUnfinishedChoice = status === "unfinished" && failedChoice !== savedChoice;

  return (
    <s-stack gap="small-200">
      <s-switch label={i18n.translate("receipt_label")} checked={shownChoice} onChange={(event) => chooseGiftReceipt(readChecked(event.currentTarget))} />
      <s-text color="subdued">{i18n.translate("receipt_hint")}</s-text>
      {hasUnfinishedChoice ? (
        <s-banner tone="warning" heading={i18n.translate("save_unfinished_heading")}>
          <s-paragraph>{i18n.translate("save_unfinished_body")}</s-paragraph>
        </s-banner>
      ) : null}
    </s-stack>
  );
}
