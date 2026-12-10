"use client";

import { type ReactNode } from "react";

import { useElementId } from "@/registry/extend-shopify/hooks/use-wc";
import { useSaveBarForm } from "@/registry/extend-shopify/hooks/use-save-bar-form";
import { SaveBar } from "@/registry/extend-shopify/ui/save-bar";

import { DEFAULT_PREFERENCE_LINKS, validateAppSettings, type AppSettings, type PreferenceLink } from "./app-settings";
import { LoadErrorBanner, LoadingSection, SaveErrorBanner } from "./settings-page-states";
import {
  BusinessDetailsSection,
  ConnectedAccountsSection,
  FooterHelp,
  NotificationsSection,
  PreferencesSection,
  ResetModal,
  ToolsSection,
} from "./settings-page-sections";

export type SettingsPageProps = {
  /** The form starts from these. Change the page's `key` when other settings load, so it starts over. Null while they load, or when they could not be loaded. */
  settings: AppSettings | null;
  isLoading?: boolean;
  isAccountConnected?: boolean;
  preferenceLinks?: PreferenceLink[];
  learnMoreHref?: string;
  /** Saves to your backend. Reject when the save fails, and the page shows the error and keeps the save bar. */
  onSave: (settings: AppSettings) => Promise<void>;
  onRetryLoad?: () => void;
  onConnectAccount?: () => void;
  onDisconnectAccount?: () => void;
  onResetSettings?: () => void;
  onExportSettings?: () => void;
};

function PageShell({ children }: { children: ReactNode }) {
  return (
    <s-page heading="Settings" inlineSize="small">
      {children}
    </s-page>
  );
}

function SettingsEditor({
  settings,
  isAccountConnected = false,
  preferenceLinks = DEFAULT_PREFERENCE_LINKS,
  learnMoreHref,
  onSave,
  onConnectAccount,
  onDisconnectAccount,
  onResetSettings,
  onExportSettings,
}: SettingsPageProps & { settings: AppSettings }) {
  const saveBarId = useElementId("settings-save-bar");
  const resetModalId = useElementId("reset-settings-modal");
  const form = useSaveBarForm({
    saveBarId,
    savedValues: settings,
    validate: validateAppSettings,
    onSave: async (values) => {
      await onSave(values);
      shopify.toast.show("Settings saved");
    },
  });
  const fieldProps = {
    values: form.values,
    errors: form.errors,
    onChange: form.setValue,
    onBlur: form.markTouched,
    registerField: form.registerField,
  };

  return (
    <PageShell>
      <SaveBar id={saveBarId} isSaving={form.isSaving} onSave={form.save} onDiscard={form.discard} />
      {form.hasSaveFailed && <SaveErrorBanner onRetry={form.save} />}
      <BusinessDetailsSection {...fieldProps} />
      <NotificationsSection values={form.values} onChange={form.setValue} learnMoreHref={learnMoreHref} />
      <ConnectedAccountsSection
        isAccountConnected={isAccountConnected}
        onConnect={() => onConnectAccount?.()}
        onDisconnect={() => onDisconnectAccount?.()}
      />
      <PreferencesSection links={preferenceLinks} />
      <ToolsSection resetModalId={resetModalId} onExport={() => onExportSettings?.()} />
      {learnMoreHref && <FooterHelp learnMoreHref={learnMoreHref} />}
      <ResetModal
        id={resetModalId}
        onReset={() => {
          onResetSettings?.();
          shopify.toast.show("Settings reset");
        }}
      />
    </PageShell>
  );
}

export function SettingsPage(props: SettingsPageProps) {
  const { settings, isLoading = false, onRetryLoad } = props;

  if (isLoading) {
    return (
      <PageShell>
        <LoadingSection />
      </PageShell>
    );
  }
  if (!settings) {
    return (
      <PageShell>
        <LoadErrorBanner onRetry={() => onRetryLoad?.()} />
      </PageShell>
    );
  }
  return <SettingsEditor {...props} settings={settings} />;
}
