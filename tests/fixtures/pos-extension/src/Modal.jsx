import { render } from "preact";
import { useState } from "preact/hooks";
import "@shopify/ui-extensions/preact";

const POINTS_QUERY = `query LoyaltyPoints($id: ID!) { customer(id: $id) { displayName loyaltyPoints tier } }`;

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const url = navigation.currentEntry.url;
  return url?.includes("Details") ? <DetailsScreen /> : <PointsScreen />;
}

function PointsScreen() {
  const { i18n } = shopify;
  const [customer, setCustomer] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  async function loadPoints() {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch("shopify:admin/api/graphql.json", {
        method: "POST",
        body: JSON.stringify({ query: POINTS_QUERY, variables: { id: "gid://shopify/Customer/1" } }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.errors[0].message);
      setCustomer(body.data.customer);
      shopify.toast.show(i18n.translate("pointsLoaded", { name: body.data.customer.displayName }));
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <s-page heading={i18n.translate("modalHeading")}>
      <s-scroll-box>
        <s-stack gap="base">
          {errorMessage ? <s-banner tone="critical" heading={i18n.translate("loadFailed")}>{i18n.translate("loadFailedBody", { message: errorMessage })}</s-banner> : null}
          <s-text>{customer ? i18n.translate("pointsBalance", { name: customer.displayName, points: customer.loyaltyPoints }) : i18n.translate("pointsHint")}</s-text>
          <s-button variant="primary" loading={isLoading} onClick={loadPoints}>
            {i18n.translate("checkPoints")}
          </s-button>
          <s-button disabled={!customer} onClick={() => navigation.navigate("Details", { state: customer })}>
            {i18n.translate("showDetails")}
          </s-button>
          <s-button commandFor="reset-modal" command="--show">
            {i18n.translate("resetPoints")}
          </s-button>
        </s-stack>
      </s-scroll-box>
      <s-modal id="reset-modal" heading={i18n.translate("resetHeading")}>
        <s-text>{i18n.translate("resetBody")}</s-text>
        <s-button
          slot="primary-action"
          tone="critical"
          commandFor="reset-modal"
          command="--hide"
          onClick={() => shopify.toast.show(i18n.translate("pointsReset", { name: customer?.displayName ?? "" }))}
        >
          {i18n.translate("resetConfirm")}
        </s-button>
        <s-button slot="secondary-actions" commandFor="reset-modal" command="--hide">
          {i18n.translate("resetCancel")}
        </s-button>
      </s-modal>
    </s-page>
  );
}

function DetailsScreen() {
  const { i18n } = shopify;
  const customer = navigation.currentEntry.getState();
  return (
    <s-page heading={i18n.translate("detailsHeading")}>
      <s-scroll-box>
        <s-stack gap="base">
          <s-text>{i18n.translate("detailsBody", { name: customer.displayName, tier: customer.tier })}</s-text>
          <s-button onClick={() => navigation.back()}>{i18n.translate("back")}</s-button>
        </s-stack>
      </s-scroll-box>
    </s-page>
  );
}
