import { runCommand } from "./command-target";
import type { ElementSpec } from "./element-spec";
import { PosElement } from "./pos-element";
import { readText } from "./prop-readers";
import { createElementWith, createSlot, queryRequired } from "./shadow-dom";
import { ID_PROP } from "./shared-specs";

const LINK_STYLES = `
  :host { display: inline; font-family: var(--pos-font-family); font-size: var(--pos-font-size-body); line-height: var(--pos-font-line-height); }
  .link { margin: 0; padding: 0; border: 0; background: none; color: var(--pos-color-link); font: inherit; cursor: pointer; appearance: none; }
  .link:focus-visible { outline: var(--pos-state-focus-width) solid var(--pos-color-action); outline-offset: var(--pos-state-focus-width); }
  .link:active { opacity: var(--pos-state-pressed-opacity); }
`;

export class SLinkElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-link",
    props: {
      ...ID_PROP,
      accessibilityLabel: { type: "string" },
      command: { type: "keyword", values: ["--auto", "--copy", "--hide", "--show", "--toggle"], default: "--auto" },
      commandFor: { type: "string" },
    },
    events: ["click"],
    slots: [],
  };

  static readonly styles = LINK_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const link = createElementWith("button", "link", createSlot());
    link.setAttribute("type", "button");
    root.append(link);
    this.addEventListener("click", () => runCommand(this, String(this.getPropValue("command")), readText(this.getPropValue("commandFor"))));
  }

  protected renderContent(root: ShadowRoot): void {
    const label = readText(this.getPropValue("accessibilityLabel"));
    const link = queryRequired(root, ".link");
    if (label === undefined) link.removeAttribute("aria-label");
    else link.setAttribute("aria-label", label);
  }
}
