"use client";

import * as React from "react";

import { CodeBlock } from "@/components/code-block";
import { applyOrigin } from "@/lib/polish/guide-origin";

/**
 * Shows a command from the setup guide pointed at the address you are on. It renders the guide's
 * own addresses first and corrects them after mount, so server and client markup match.
 */
export function OriginCodeBlock({ code, lang }: { code: string; lang?: string }) {
  const [origin, setOrigin] = React.useState<string | null>(null);
  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  return <CodeBlock code={origin ? applyOrigin(code, origin) : code} lang={lang} />;
}
