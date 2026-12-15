/** The empty style element that `ExtensionElement` fills with container-query rules. An element that lays out its own slots creates it here, instead of calling `super.buildContent`, which would add a second default slot. */
export function createResponsiveStyle(): HTMLStyleElement {
  const style = document.createElement("style");
  style.className = "responsive";
  return style;
}
