export function LoadingSection() {
  return (
    <s-section accessibilityLabel="Home">
      <s-stack direction="inline" gap="small" alignItems="center" justifyContent="center" padding="large">
        <s-spinner size="base" accessibilityLabel="Loading home" />
        <s-text>Loading home</s-text>
      </s-stack>
    </s-section>
  );
}
