// The markup of Shopify's own docs examples, so each sample can sit next to Shopify's screenshot of it.
// Tags that are not drawn yet (ticket 7 and 8) are replaced by s-text or s-box and marked in the name.

export interface LayoutSample {
  readonly name: string;
  readonly screenshot?: string;
  readonly height?: string;
  readonly html: string;
}

export const LAYOUT_SAMPLES: readonly LayoutSample[] = [
  { name: "s-box", screenshot: "box-default.png", html: `<s-box padding="base"><s-text>View shipping settings</s-text></s-box>` },
  {
    name: "s-stack (badges are s-text until ticket 7)",
    screenshot: "stack-default.png",
    html: `<s-stack gap="small" direction="inline" justifyContent="center"><s-text>Paid</s-text><s-text tone="success">Active</s-text></s-stack>`,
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
    html: `<s-text><s-text type="strong">Name:</s-text> Jane Doe</s-text><br><s-text type="small" color="subdued">Small and subdued</s-text><br><s-text tone="critical">Critical tone</s-text>`,
  },
  {
    name: "s-section (radios are s-text until ticket 8)",
    screenshot: "section-default.png",
    html: `<s-section heading="Select product category"><s-text slot="secondary-actions">Edit</s-text><s-box paddingBlock="small"><s-text>Snowboards</s-text></s-box><s-box paddingBlock="small"><s-text>Jackets</s-text></s-box><s-box paddingBlock="small"><s-text>Label</s-text></s-box></s-section>`,
  },
  {
    name: "s-page (the action is s-text until ticket 7)",
    screenshot: "page-default.png",
    height: "420px",
    html: `<s-page heading="Title"><s-text slot="secondary-actions">Action</s-text></s-page>`,
  },
  {
    name: "s-pos-block",
    screenshot: "pos-block-default.png",
    html: `<s-pos-block><s-box paddingBlock="base"><s-text>Customer Loyalty</s-text></s-box></s-pos-block>`,
  },
  {
    name: "s-empty-state (icon and button are s-text until ticket 7)",
    screenshot: "emptystate-default.png",
    html: `<s-empty-state heading="Empty state title" subheading="Supporting copy"><s-text slot="graphic">(graphic slot)</s-text><s-text slot="primary-action">(primary action slot)</s-text></s-empty-state>`,
  },
  {
    name: "s-tabs, s-tab-list, s-tab, s-tab-panel",
    screenshot: "tab-default.png",
    html: `<s-tabs defaultValue="tab1"><s-tab-list><s-tab controls="tab1">Tab 1</s-tab><s-tab controls="tab2">Tab 2</s-tab></s-tab-list><s-tab-panel id="tab1"><s-text>Content for Tab 1</s-text></s-tab-panel><s-tab-panel id="tab2"><s-text>Content for Tab 2</s-text></s-tab-panel></s-tabs>`,
  },
  {
    name: "s-scroll-box (rows are s-text until ticket 8)",
    screenshot: "scrollbox-default.png",
    html: `<s-scroll-box maxBlockSize="96px"><s-box paddingBlock="small"><s-text>True Twin board</s-text></s-box><s-box paddingBlock="small"><s-text>Directional board</s-text></s-box><s-box paddingBlock="small"><s-text>Volume shifted board</s-text></s-box><s-box paddingBlock="small"><s-text>Asymmetrical board</s-text></s-box></s-scroll-box>`,
  },
  { name: "s-pos-list (Shopify has no image for it)", html: `<s-pos-list id="sample-list"><s-text slot="header">Customers</s-text></s-pos-list>` },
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
