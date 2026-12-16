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
  selectionIds?: readonly { id: string; variants?: readonly { id: string }[] }[];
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

function inputsIn(dialog: HTMLElement, kind: "product" | "variant"): HTMLInputElement[] {
  return [...dialog.querySelectorAll<HTMLInputElement>(`input[data-${kind}]`)];
}

/** Like the real picker, a product is in the result when at least one of its variants is ticked, and it carries only those variants. */
function checkedProducts(dialog: HTMLElement): StandInProduct[] {
  const checkedVariantIds = new Set(
    inputsIn(dialog, "variant")
      .filter((input) => input.checked)
      .map((input) => input.value),
  );
  const checkedProductIds = new Set(
    inputsIn(dialog, "product")
      .filter((input) => input.checked)
      .map((input) => input.value),
  );
  return RESOURCE_PICKER_PRODUCTS.filter((product) => checkedProductIds.has(product.id)).map((product) =>
    product.hasOnlyDefaultVariant
      ? product
      : { ...product, variants: product.variants.filter((variant) => checkedVariantIds.has(variant.id)) },
  );
}

function syncProductWithVariants(productInput: HTMLInputElement, variantInputs: readonly HTMLInputElement[]): void {
  const tickedCount = variantInputs.filter((input) => input.checked).length;
  productInput.checked = tickedCount > 0;
  productInput.indeterminate = tickedCount > 0 && tickedCount < variantInputs.length;
}

function linkProductToVariants(productInput: HTMLInputElement, variantInputs: readonly HTMLInputElement[]): void {
  productInput.addEventListener("change", () => {
    for (const input of variantInputs) input.checked = productInput.checked;
    productInput.indeterminate = false;
  });
  for (const input of variantInputs) {
    input.addEventListener("change", () => syncProductWithVariants(productInput, variantInputs));
  }
}

function keepWithinLimit(dialog: HTMLElement, limit: number | undefined): void {
  if (limit === undefined) return;
  for (const input of inputsIn(dialog, "product")) {
    input.addEventListener("change", () => {
      if (!input.checked) return;
      if (inputsIn(dialog, "product").filter((candidate) => candidate.checked).length > limit) {
        input.checked = false;
        input.dispatchEvent(new Event("change"));
      }
    });
  }
}

type Preselection = ReadonlyMap<string, ReadonlySet<string> | "all">;

function toPreselection(selectionIds: ResourcePickerStandInOptions["selectionIds"]): Preselection {
  return new Map(
    (selectionIds ?? []).map((resource) => [
      resource.id,
      resource.variants ? new Set(resource.variants.map((variant) => variant.id)) : ("all" as const),
    ]),
  );
}

function isVariantPreselected(preselection: Preselection, product: StandInProduct, variantId: string): boolean {
  const selected = preselection.get(product.id);
  if (selected === undefined) return false;
  return selected === "all" || selected.has(variantId);
}

function checkboxRow(input: HTMLInputElement, text: string): HTMLLabelElement {
  const label = document.createElement("label");
  label.append(input, document.createTextNode(text));
  return label;
}

function productRows(product: StandInProduct, preselection: Preselection): HTMLElement {
  const group = document.createElement("div");
  const productInput = Object.assign(document.createElement("input"), { type: "checkbox", value: product.id });
  productInput.dataset.product = "";
  group.append(checkboxRow(productInput, product.title));
  const variantInputs = product.variants.map((variant) => {
    const input = Object.assign(document.createElement("input"), { type: "checkbox", value: variant.id });
    input.dataset.variant = "";
    input.checked = isVariantPreselected(preselection, product, variant.id);
    return input;
  });
  if (!product.hasOnlyDefaultVariant) {
    product.variants.forEach((variant, index) => {
      const row = checkboxRow(variantInputs[index], variant.title);
      row.style.marginLeft = "1.5rem";
      group.append(row);
    });
  }
  linkProductToVariants(productInput, variantInputs);
  syncProductWithVariants(productInput, variantInputs);
  if (product.hasOnlyDefaultVariant) productInput.checked = preselection.has(product.id);
  return group;
}

function fillDialog(
  dialog: HTMLElement,
  products: readonly StandInProduct[],
  preselection: Preselection,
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
  list.append(...products.map((product) => productRows(product, preselection)));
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
  const { cancelButton, addButton } = fillDialog(
    dialog,
    productsForQuery(options.filter?.query),
    toPreselection(options.selectionIds),
  );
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
