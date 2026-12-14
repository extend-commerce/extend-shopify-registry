// The gallery has no Shopify resource picker. This dialog stands in for `shopify.resourcePicker`:
// a labelled list the preview can click, not a drawing of the admin picker.

export type StandInProduct = {
  id: string;
  title: string;
  hasOnlyDefaultVariant: boolean;
  variants: { id: string; title: string }[];
};

export const RESOURCE_PICKER_PRODUCTS: readonly StandInProduct[] = [
  {
    id: "gid://shopify/Product/blue-sweater",
    title: "Blue sweater",
    hasOnlyDefaultVariant: false,
    variants: [
      { id: "gid://shopify/ProductVariant/blue-sweater-small", title: "Small" },
      { id: "gid://shopify/ProductVariant/blue-sweater-large", title: "Large" },
    ],
  },
  {
    id: "gid://shopify/Product/wool-scarf",
    title: "Wool scarf",
    hasOnlyDefaultVariant: true,
    variants: [{ id: "gid://shopify/ProductVariant/wool-scarf", title: "Default Title" }],
  },
  {
    id: "gid://shopify/Product/canvas-tote",
    title: "Canvas tote",
    hasOnlyDefaultVariant: true,
    variants: [{ id: "gid://shopify/ProductVariant/canvas-tote", title: "Default Title" }],
  },
  {
    id: "gid://shopify/Product/linen-shirt",
    title: "Linen shirt",
    hasOnlyDefaultVariant: false,
    variants: [{ id: "gid://shopify/ProductVariant/linen-shirt-medium", title: "Medium" }],
  },
];

export type ResourcePickerStandInOptions = {
  multiple?: boolean | number;
  selectionIds?: readonly { id: string }[];
  filter?: { query?: string };
};

const DIALOG_STYLES = [
  "position: fixed",
  "top: 4.5rem",
  "left: 1rem",
  "z-index: 1100",
  "margin: 0",
  "padding: 1rem",
  "border: 1px solid #ccc",
  "border-radius: 0.5rem",
  "background: #fff",
  "color: #101010",
  "font: inherit",
  "max-width: 24rem",
].join(";");

function selectionLimit(multiple: boolean | number | undefined): number | undefined {
  if (multiple === true || multiple === undefined) return undefined;
  if (multiple === false) return 1;
  return multiple;
}

function productsForQuery(query: string | undefined): StandInProduct[] {
  const term = query?.trim().toLowerCase() ?? "";
  if (term === "") return [...RESOURCE_PICKER_PRODUCTS];
  return RESOURCE_PICKER_PRODUCTS.filter((product) => product.title.toLowerCase().includes(term));
}

function checkedProducts(dialog: HTMLElement): StandInProduct[] {
  const ids = new Set(
    [...dialog.querySelectorAll<HTMLInputElement>("input:checked")].map((input) => input.value),
  );
  return RESOURCE_PICKER_PRODUCTS.filter((product) => ids.has(product.id));
}

function keepWithinLimit(dialog: HTMLElement, limit: number | undefined): void {
  if (limit === undefined) return;
  for (const input of dialog.querySelectorAll<HTMLInputElement>("input")) {
    input.addEventListener("change", () => {
      if (!input.checked) return;
      if (dialog.querySelectorAll("input:checked").length > limit) input.checked = false;
    });
  }
}

function fillDialog(
  dialog: HTMLElement,
  products: readonly StandInProduct[],
  selectedIds: ReadonlySet<string>,
): { cancelButton: HTMLButtonElement; addButton: HTMLButtonElement } {
  dialog.className = "resource-picker-stand-in";
  const style = document.createElement("style");
  style.textContent = [
    ".resource-picker-stand-in p { margin: 0 0 0.5rem; }",
    ".resource-picker-stand-in label { display: flex; gap: 0.5rem; align-items: center; margin: 0.25rem 0; }",
    ".resource-picker-stand-in button { margin: 0.75rem 0.5rem 0 0; font: inherit; cursor: pointer; }",
  ].join("\n");
  const heading = Object.assign(document.createElement("p"), { textContent: "Resource picker" });
  const tag = Object.assign(document.createElement("p"), { textContent: "Preview stand-in" });
  const list = document.createElement("div");
  for (const product of products) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = product.id;
    input.checked = selectedIds.has(product.id);
    label.append(input, document.createTextNode(product.title));
    list.append(label);
  }
  const cancelButton = Object.assign(document.createElement("button"), { type: "button", textContent: "Cancel" });
  const addButton = Object.assign(document.createElement("button"), { type: "button", textContent: "Add selected products" });
  dialog.append(style, heading, tag, list, cancelButton, addButton);
  return { cancelButton, addButton };
}

export function openResourcePickerStandIn(options: ResourcePickerStandInOptions = {}): Promise<StandInProduct[] | undefined> {
  const dialog = document.createElement("div");
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-label", "Resource picker");
  dialog.style.cssText = DIALOG_STYLES;
  const selectedIds = new Set(options.selectionIds?.map((resource) => resource.id) ?? []);
  const { cancelButton, addButton } = fillDialog(dialog, productsForQuery(options.filter?.query), selectedIds);
  keepWithinLimit(dialog, selectionLimit(options.multiple));
  document.body.append(dialog);

  return new Promise((resolve) => {
    let isSettled = false;
    const finish = (products: StandInProduct[] | undefined): void => {
      if (isSettled) return;
      isSettled = true;
      dialog.remove();
      resolve(products);
    };
    cancelButton.addEventListener("click", () => finish(undefined));
    addButton.addEventListener("click", () => finish(checkedProducts(dialog)));
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape") finish(undefined);
    });
  });
}
