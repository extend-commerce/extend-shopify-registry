// The markup of Shopify's own docs examples, so each sample can sit next to Shopify's screenshot of it.
// Tags that are not drawn yet (the form tags of ticket 41) are replaced by s-text and marked in the name.

export interface LayoutSample {
  readonly name: string;
  readonly screenshot?: string;
  /** Shrinks the sample to its content and centres it, as Shopify's images do for content without a natural width. */
  readonly isCentered?: boolean;
  /** The id of an s-modal that the page opens, since Shopify's image shows the modal open. */
  readonly opensModal?: string;
  readonly html: string;
}

export const LAYOUT_SAMPLES: readonly LayoutSample[] = [
  { name: "s-box", screenshot: "box-default.png", html: `<s-box padding="base"><s-text>View shipping settings</s-text></s-box>` },
  {
    name: "s-stack",
    screenshot: "stack-default.png",
    isCentered: true,
    html: `<s-stack gap="small" direction="inline" justifyContent="center"><s-badge tone="neutral">Paid</s-badge><s-badge tone="success">Active</s-badge></s-stack>`,
  },
  { name: "s-divider", screenshot: "divider-default.png", html: `<s-box padding="base"><s-text>Above</s-text><s-divider></s-divider><s-text>Below</s-text></s-box>` },
  {
    name: "s-heading",
    screenshot: "heading-default.png",
    html: `<s-heading>Heading (H2)</s-heading><s-section><s-heading>Heading (H3)</s-heading><s-section><s-heading>Heading (H4)</s-heading></s-section></s-section>`,
  },
  {
    name: "s-text",
    screenshot: "text-default.png",
    isCentered: true,
    html: `<s-text><s-text type="strong">Name:</s-text> Jane Doe</s-text><br><s-text type="small" color="subdued">Small and subdued</s-text><br><s-text tone="critical">Critical tone</s-text>`,
  },
  {
    name: "s-section (the radios are s-text until ticket 41)",
    screenshot: "section-default.png",
    html: `<s-section heading="Select product category"><s-button slot="secondary-actions">Edit</s-button><s-box paddingBlock="small"><s-text>Snowboards</s-text></s-box><s-box paddingBlock="small"><s-text>Jackets</s-text></s-box><s-box paddingBlock="small"><s-text>Label</s-text></s-box></s-section>`,
  },
  {
    name: "s-page",
    screenshot: "page-default.png",
    isCentered: true,
    html: `<div style="inline-size: 393px; block-size: 500px"><s-page heading="Title"><s-button slot="secondary-actions">Action</s-button></s-page></div>`,
  },
  {
    name: "s-pos-block",
    screenshot: "pos-block-default.png",
    html: `<s-pos-block><s-box paddingBlock="base"><s-text>Customer Loyalty</s-text></s-box></s-pos-block>`,
  },
  {
    name: "s-empty-state",
    screenshot: "emptystate-default.png",
    html: `<s-empty-state heading="Empty state title" subheading="Supporting copy"><s-icon slot="graphic" type="info"></s-icon><s-button slot="primary-action" variant="primary">Primary action</s-button></s-empty-state>`,
  },
  {
    name: "s-tabs, s-tab-list, s-tab, s-tab-panel",
    screenshot: "tab-default.png",
    html: `<s-tabs defaultValue="tab1"><s-tab-list><s-tab controls="tab1">Tab 1</s-tab><s-tab controls="tab2">Tab 2</s-tab></s-tab-list><s-tab-panel id="tab1"><s-text>Content for Tab 1</s-text></s-tab-panel><s-tab-panel id="tab2"><s-text>Content for Tab 2</s-text></s-tab-panel></s-tabs>`,
  },
  {
    name: "s-scroll-box (the rows are s-text until ticket 41)",
    screenshot: "scrollbox-default.png",
    html: `<s-scroll-box maxBlockSize="96px"><s-box paddingBlock="small"><s-text>True Twin board</s-text></s-box><s-box paddingBlock="small"><s-text>Directional board</s-text></s-box><s-box paddingBlock="small"><s-text>Volume shifted board</s-text></s-box><s-box paddingBlock="small"><s-text>Asymmetrical board</s-text></s-box></s-scroll-box>`,
  },
  { name: "s-pos-list (Shopify has no image for it)", html: `<s-pos-list id="sample-list"><s-text slot="header">Customers</s-text></s-pos-list>` },
  {
    name: "s-button",
    screenshot: "button-default.png",
    html: `<s-button variant="primary">Add customer</s-button><s-box paddingBlockStart="small"><s-button variant="secondary">Select more items</s-button></s-box>`,
  },
  {
    name: "s-clickable",
    screenshot: "clickable-default.png",
    html: `<s-clickable><s-box padding="base"><s-text>View shipping settings</s-text></s-box></s-clickable>`,
  },
  { name: "s-link", screenshot: "link-default.png", isCentered: true, html: `<s-link>Tappable link</s-link>` },
  {
    name: "s-tile",
    screenshot: "tile-default.png",
    isCentered: true,
    html: `<div style="inline-size: 171px"><s-tile heading="Extension title" subheading="Subtitle"></s-tile><s-box paddingBlockStart="large-100"><s-tile heading="Extension title" subheading="Subtitle" tone="accent"></s-tile></s-box></div>`,
  },
  {
    name: "s-badge",
    screenshot: "badge-default.png",
    isCentered: true,
    html: `<s-stack direction="inline" gap="small" justifyContent="center"><s-badge tone="neutral">Paid</s-badge><s-badge tone="success">Active</s-badge><s-badge tone="info">Draft</s-badge><s-badge tone="warning">On hold</s-badge><s-badge tone="critical">Action required</s-badge></s-stack>`,
  },
  {
    name: "s-banner",
    screenshot: "banner-default.png",
    html: `<s-stack gap="small"><s-banner heading="Marked as delivered" tone="success"><s-button slot="primary-action">Dismiss</s-button></s-banner><s-banner heading="Ready for shipping" tone="info"><s-button slot="primary-action">Dismiss</s-button></s-banner><s-banner heading="Couldn't restock items" tone="warning"><s-button slot="primary-action">Dismiss</s-button></s-banner><s-banner heading="Action failed. Contact developer" tone="critical"><s-button slot="primary-action">Dismiss</s-button></s-banner></s-stack>`,
  },
  {
    name: "s-modal (open; the page leaves out the backdrop, as Shopify's image does)",
    screenshot: "modal-default.png",
    opensModal: "modal",
    html: `<s-button command="--show" commandFor="modal">Open modal</s-button><s-modal id="modal" heading="Changes could not be saved">Please check your internet connection and try again.<s-button slot="primary-action">OK</s-button></s-modal>`,
  },
  { name: "s-spinner", screenshot: "spinner-default.png", isCentered: true, html: `<s-spinner accessibilityLabel="Loading content"></s-spinner>` },
  {
    name: "s-embed (sized to the width, since Shopify's image does not show 400 by 600)",
    screenshot: "embed-default.png",
    html: `<s-embed inlineSize="100%" type="application/pdf" src="print-preview.pdf"></s-embed>`,
  },
  {
    name: "s-icon",
    screenshot: "icon-default.png",
    isCentered: true,
    html: `<s-stack direction="inline" gap="large" justifyContent="center"><s-icon type="arrow-up"></s-icon><s-icon type="arrow-down"></s-icon><s-icon type="arrow-left"></s-icon><s-icon type="arrow-right"></s-icon></s-stack>`,
  },
  { name: "s-image", screenshot: "image-default.png", html: `<s-image src="example.png" inlineSize="auto"></s-image>` },
  { name: "s-qr-code (Shopify has no image for it)", isCentered: true, html: `<s-qr-code content="https://extend-shopify-registry.vercel.app"></s-qr-code>` },
];

export const SAMPLE_LIST_ROWS = ["Jane Doe", "Sam Roe", "Alex Poe"].map((name, index) => ({ id: String(index), templateFor: "customer", name }));

export const SAMPLE_LIST_TEMPLATES = {
  templates: [
    {
      templateId: "customer",
      type: "button" as const,
      children: [{ kind: "element" as const, tag: "s-text", children: [{ kind: "text" as const, segments: [{ path: "name" }] }] }],
    },
  ],
};
