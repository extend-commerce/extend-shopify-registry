import type { DetailedHTMLProps, HTMLAttributes } from "react";

// @shopify/app-bridge-types declares <ui-save-bar> on the global JSX namespace, but React 19 reads
// React.JSX, so the element is missing there. This is the one gap; the rest of that package works as is.
declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "ui-save-bar": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & { discardConfirmation?: boolean };
    }
  }
}
