import { render } from "preact";
import { useState } from "preact/hooks";
// Connects the signals on `shopify` to Preact, as Shopify's scaffolds do.
import "@shopify/ui-extensions/preact";

const OFFER_VARIANT_ID = "gid://shopify/ProductVariant/1004";
const WRITE_TIMEOUT_MS = 10_000;

export default async () => {
  render(<Extension />, document.body);
};

function withTimeout(promise) {
  return Promise.race([promise, new Promise((_resolve, reject) => setTimeout(() => reject(new Error("timeout")), WRITE_TIMEOUT_MS))]);
}

function Extension() {
  const { i18n } = shopify;
  const [offerStatus, setOfferStatus] = useState("idle");
  const [noteStatus, setNoteStatus] = useState("idle");
  const itemCount = shopify.lines.value.reduce((count, line) => count + line.quantity, 0);
  const { canAddCartLine } = shopify.instructions.value.lines;
  const { canUpdateNote } = shopify.instructions.value.notes;

  async function addOffer() {
    setOfferStatus("working");
    try {
      const result = await withTimeout(shopify.applyCartLinesChange({ type: "addCartLine", merchandiseId: OFFER_VARIANT_ID, quantity: 1 }));
      setOfferStatus(result.type === "error" ? "failed" : "added");
    } catch {
      setOfferStatus("unfinished");
    }
  }

  async function saveNote() {
    setNoteStatus("working");
    try {
      const result = await withTimeout(shopify.applyNoteChange({ type: "updateNote", note: i18n.translate("noteText") }));
      setNoteStatus(result.type === "error" ? "failed" : "saved");
    } catch {
      setNoteStatus("unfinished");
    }
  }

  return (
    <s-stack gap="base">
      <s-heading>{i18n.translate("heading")}</s-heading>
      <s-text data-testid="item-count">{i18n.translate("itemCount", { count: itemCount })}</s-text>
      <s-text data-testid="note">{shopify.note.value ?? i18n.translate("noNote")}</s-text>
      {offerStatus === "failed" ? <s-banner tone="critical">{i18n.translate("offerFailed")}</s-banner> : null}
      {offerStatus === "unfinished" ? <s-banner tone="warning">{i18n.translate("offerUnfinished")}</s-banner> : null}
      {noteStatus === "failed" ? <s-banner tone="critical">{i18n.translate("noteFailed")}</s-banner> : null}
      {noteStatus === "unfinished" ? <s-banner tone="warning">{i18n.translate("noteUnfinished")}</s-banner> : null}
      {canAddCartLine ? (
        <s-button variant="secondary" loading={offerStatus === "working"} onClick={addOffer}>
          {i18n.translate("addOffer")}
        </s-button>
      ) : (
        <s-text tone="neutral">{i18n.translate("cannotAdd")}</s-text>
      )}
      {canUpdateNote ? (
        <s-button variant="secondary" loading={noteStatus === "working"} onClick={saveNote}>
          {i18n.translate("saveNote")}
        </s-button>
      ) : null}
    </s-stack>
  );
}
