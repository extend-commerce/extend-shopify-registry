import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";

const DISCOUNT_PERCENT = 10;

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { i18n } = shopify;
  const [cart, setCart] = useState(shopify.cart.current.value);
  const [isApplying, setIsApplying] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => shopify.cart.current.subscribe(setCart), []);

  const discountTitle = i18n.translate("discount_title");
  const isApplied = cart.cartDiscounts.some((discount) => discount.discountDescription === discountTitle);

  async function applyDiscount() {
    setIsApplying(true);
    setHasFailed(false);
    try {
      await shopify.cart.applyCartDiscount("Percentage", discountTitle, String(DISCOUNT_PERCENT));
      shopify.toast.show(i18n.translate("toast_applied", { percent: DISCOUNT_PERCENT }));
    } catch {
      setHasFailed(true);
    } finally {
      setIsApplying(false);
    }
  }

  return (
    <s-page heading={i18n.translate("modal_heading")}>
      <s-button slot="secondary-actions" variant="primary" loading={isApplying} disabled={isApplied} onClick={applyDiscount}>
        {i18n.translate("apply_button", { percent: DISCOUNT_PERCENT })}
      </s-button>
      <s-scroll-box>
        <s-box padding="base">
          <s-stack gap="base">
            {hasFailed ? (
              <s-banner tone="critical" heading={i18n.translate("apply_failed_heading")}>
                {i18n.translate("apply_failed_body")}
              </s-banner>
            ) : null}
            <s-text>
              {isApplied
                ? i18n.translate("modal_applied", { percent: DISCOUNT_PERCENT })
                : i18n.translate("modal_intro", { percent: DISCOUNT_PERCENT, subtotal: i18n.formatCurrency(Number(cart.subtotal)) })}
            </s-text>
          </s-stack>
        </s-box>
      </s-scroll-box>
    </s-page>
  );
}
