import { type ThemeBlockStatus } from "./theme-extensions";

function readStatusLabel(block: ThemeBlockStatus): string {
  if (block.isOn) return "On";
  if (block.isUnavailable) return "Unavailable";
  return "Off";
}

function readStatusTone(block: ThemeBlockStatus): "success" | "warning" | "neutral" {
  if (block.isOn) return "success";
  if (block.isUnavailable) return "warning";
  return "neutral";
}

export function ThemeExtensionStatus({
  blocks,
  themeEditorHref,
}: {
  blocks: readonly ThemeBlockStatus[];
  /** Where "Add to theme" goes. Point it at the theme editor in the admin. */
  themeEditorHref: string;
}) {
  if (blocks.length === 0) return null;
  return (
    <s-section heading="Theme app extensions" subheading="Blocks and embeds in the online store">
      <s-stack gap="base">
        {blocks.map((block) => (
          <s-stack key={block.id} direction="inline" gap="base" alignItems="center" justifyContent="space-between">
            <s-text>{block.name}</s-text>
            <s-badge tone={readStatusTone(block)}>{readStatusLabel(block)}</s-badge>
            {!block.isOn && !block.isUnavailable && (
              <s-button variant="secondary" href={themeEditorHref}>
                Add to theme
              </s-button>
            )}
          </s-stack>
        ))}
      </s-stack>
    </s-section>
  );
}
