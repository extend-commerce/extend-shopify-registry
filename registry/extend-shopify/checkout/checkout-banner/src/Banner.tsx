import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useState } from "preact/hooks";

const BANNER_TONES = ["info", "success", "warning", "critical"] as const;
type BannerTone = (typeof BANNER_TONES)[number];
type SettingValue = string | number | boolean | undefined;

export default async () => {
  render(<Extension />, document.body);
};

function readText(setting: SettingValue): string {
  return typeof setting === "string" ? setting.trim() : "";
}

function readTone(setting: SettingValue): BannerTone {
  return BANNER_TONES.find((tone) => tone === setting) ?? "info";
}

function splitLines(message: string): string[] {
  return message.split(/\n+/).filter((line) => line.trim() !== "");
}

function Extension() {
  // The merchant's own message, so the settings are the only input. They are empty until the merchant fills them in.
  const settings = shopify.settings.value;
  const heading = readText(settings.title);
  const lines = splitLines(readText(settings.message));
  const tone = readTone(settings.tone);
  // A dismissal belongs to the message it hid, so a message the merchant edits later shows again.
  const contentKey = [tone, heading, ...lines].join("\n");
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);

  if (heading === "" && lines.length === 0) return null;
  if (dismissedKey === contentKey) return null;

  // A critical banner stays until the problem is gone (EXT-FDB-03).
  const isDismissible = settings.is_dismissible === true && tone !== "critical";

  return (
    <s-banner heading={heading === "" ? undefined : heading} tone={tone} dismissible={isDismissible} onAfterHide={() => setDismissedKey(contentKey)}>
      {lines.map((line, index) => (
        <s-paragraph key={`${index}:${line}`}>{line}</s-paragraph>
      ))}
    </s-banner>
  );
}
