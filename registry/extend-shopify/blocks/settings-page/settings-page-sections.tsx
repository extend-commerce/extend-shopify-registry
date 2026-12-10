import { Fragment } from "react";

import { type FieldErrors, type FieldRegistrar } from "@/registry/extend-shopify/hooks/use-save-bar-form";
import { useElementId } from "@/registry/extend-shopify/hooks/use-wc";
import { ChoiceListField, SelectField, TextField } from "@/registry/extend-shopify/ui/form-fields";

import {
  CURRENCY_OPTIONS,
  FREQUENCY_OPTIONS,
  NOTIFICATION_TYPE_OPTIONS,
  type AppSettings,
  type PreferenceLink,
} from "./app-settings";

type FieldSectionProps = {
  values: AppSettings;
  errors: FieldErrors<AppSettings>;
  onChange: <TName extends keyof AppSettings>(name: TName, value: AppSettings[TName]) => void;
  onBlur: (name: keyof AppSettings) => void;
  registerField: (name: keyof AppSettings) => FieldRegistrar;
};

// Name each group with heading, and say what it controls with subheading, not a paragraph in the body.
export function BusinessDetailsSection({ values, errors, onChange, onBlur, registerField }: FieldSectionProps) {
  return (
    <s-section
      heading="Business details"
      subheading="Customers see these details on invoices and order emails"
    >
      <TextField
        label="Business name"
        name="business-name"
        required
        value={values.businessName}
        error={errors.businessName}
        onValueChange={(businessName) => onChange("businessName", businessName)}
        onFieldBlur={() => onBlur("businessName")}
        fieldRef={registerField("businessName")}
      />
      <TextField
        label="Contact email"
        name="contact-email"
        required
        details="Customers reply to this address"
        value={values.contactEmail}
        error={errors.contactEmail}
        onValueChange={(contactEmail) => onChange("contactEmail", contactEmail)}
        onFieldBlur={() => onBlur("contactEmail")}
        fieldRef={registerField("contactEmail")}
      />
      <TextField
        label="Phone"
        name="phone"
        value={values.phone}
        onValueChange={(phone) => onChange("phone", phone)}
      />
      <ChoiceListField
        label="Default currency"
        name="default-currency"
        options={CURRENCY_OPTIONS}
        values={[values.defaultCurrency]}
        onValuesChange={([currency]) => {
          if (currency) onChange("defaultCurrency", currency);
        }}
      />
    </s-section>
  );
}

// The accessory slot holds what qualifies the heading, here a link to help.
export function NotificationsSection({
  values,
  onChange,
  learnMoreHref,
}: Pick<FieldSectionProps, "values" | "onChange"> & { learnMoreHref?: string }) {
  const helpTooltipId = useElementId("notifications-help-tooltip");
  return (
    <s-section
      heading="Notifications"
      subheading="Choose which updates you get and how often we send them"
    >
      {learnMoreHref && (
        <>
          <s-button
            slot="accessory"
            variant="tertiary"
            icon="info"
            href={learnMoreHref}
            target="_blank"
            accessibilityLabel="Learn more about notifications"
            interestFor={helpTooltipId}
          />
          <s-tooltip slot="accessory" id={helpTooltipId}>
            Learn more about notifications
          </s-tooltip>
        </>
      )}
      <SelectField
        label="Notification frequency"
        name="notification-frequency"
        options={FREQUENCY_OPTIONS}
        value={values.notificationFrequency}
        onValueChange={(frequency) => onChange("notificationFrequency", frequency)}
      />
      <ChoiceListField
        label="Notification types"
        name="notification-types"
        multiple
        options={NOTIFICATION_TYPE_OPTIONS}
        values={values.notificationTypes}
        onValuesChange={(types) => onChange("notificationTypes", types)}
      />
    </s-section>
  );
}

// One nested section per account, so its status and its action sit in its own header.
export function ConnectedAccountsSection({
  isAccountConnected,
  onConnect,
  onDisconnect,
}: {
  isAccountConnected: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  return (
    <s-section heading="Connected accounts" subheading="Connect an account to share your price lists and orders">
      <s-section heading="Ledger sync">
        <s-badge slot="supplemental" tone={isAccountConnected ? "success" : "neutral"}>
          {isAccountConnected ? "Connected" : "Not connected"}
        </s-badge>
        {isAccountConnected ? (
          <s-button slot="secondary-actions" tone="critical" onClick={onDisconnect}>
            Disconnect
          </s-button>
        ) : (
          <s-button slot="primary-action" variant="primary" onClick={onConnect}>
            Connect
          </s-button>
        )}
        <s-paragraph>Ledger sync receives your price lists and order totals each day</s-paragraph>
      </s-section>
    </s-section>
  );
}

// With padding="none", a padded box holds the rows. They fill the card without a second border
// and keep room for their focus rings.
export function PreferencesSection({ links }: { links: PreferenceLink[] }) {
  return (
    <s-section heading="Preferences" subheading="Manage settings for other parts of the app" padding="none">
      <s-box padding="small-400">
        {links.map((link, index) => (
          <Fragment key={link.heading}>
            {index > 0 && (
              <s-box paddingInline="small-100">
                <s-divider />
              </s-box>
            )}
            <s-clickable
              padding="small-100"
              borderRadius="base"
              href={link.href}
              accessibilityLabel={link.accessibilityLabel}
            >
              <s-grid gridTemplateColumns="1fr auto" alignItems="center" gap="base">
                <s-box>
                  <s-heading>{link.heading}</s-heading>
                  <s-paragraph color="subdued">{link.description}</s-paragraph>
                </s-box>
                <s-icon type="chevron-right" />
              </s-grid>
            </s-clickable>
          </Fragment>
        ))}
      </s-box>
    </s-section>
  );
}

// Each tool is a nested section. Its heading and subheading describe it, its button sits in
// secondary-actions, and a divider separates it from the next tool.
export function ToolsSection({ resetModalId, onExport }: { resetModalId: string; onExport: () => void }) {
  return (
    <s-section heading="Tools" subheading="Back up or reset your app settings">
      <s-section
        heading="Reset app settings"
        subheading="Put every setting back to its default. This can’t be undone."
      >
        <s-button slot="secondary-actions" tone="critical" commandFor={resetModalId} command="--show">
          Reset
        </s-button>
      </s-section>
      <s-divider />
      <s-section heading="Export settings" subheading="Download a backup of your current settings">
        <s-button slot="secondary-actions" onClick={onExport}>
          Export
        </s-button>
      </s-section>
    </s-section>
  );
}

export function ResetModal({ id, onReset }: { id: string; onReset: () => void }) {
  return (
    <s-modal id={id} heading="Reset app settings">
      <s-text>Your settings go back to their defaults. This can’t be undone.</s-text>
      <s-button slot="secondary-actions" commandFor={id} command="--hide">
        Cancel
      </s-button>
      <s-button
        slot="primary-action"
        variant="primary"
        tone="critical"
        commandFor={id}
        command="--hide"
        onClick={onReset}
      >
        Reset settings
      </s-button>
    </s-modal>
  );
}

export function FooterHelp({ learnMoreHref }: { learnMoreHref: string }) {
  return (
    <s-stack alignItems="center" paddingBlock="large">
      <s-text color="subdued">
        Learn more about{" "}
        <s-link href={learnMoreHref} target="_blank">
          managing app settings
        </s-link>
      </s-text>
    </s-stack>
  );
}
