# POS UI components today, and whether a browser gallery can preview them

Research for ticket #29, part of map #27. Checked 2026-12-11 against Shopify's docs at `latest` (API version 2026-10), `@shopify/ui-extensions` 2026.10.3, `@shopify/dev-mcp` 1.19.6 and the live `polaris-2.js` on Shopify's CDN.

## Answer

**What POS uses.** Polaris web components (`s-*` tags) written in Preact, on API version 2026-10. React and remote UI ended at API version 2025-07. Everything later is web components.

**Can a browser page preview them?** Only partly, and never faithfully. POS components are drawn natively by the POS app on iOS and Android. Shopify ships no browser runtime for them. I loaded Shopify's component script in a plain page and tested it. It knows 28 of the 40 POS tags. The 12 it does not know include `s-tile` and `s-pos-block`, the two a POS extension cannot do without. Those render as nothing, or as plain unstyled text. The 28 it does know render in the web admin look, not the POS look.

**Closest honest preview.** A labelled, approximate one. Use a POS-sized frame, load `polaris-2.js` for the 28 shared tags, and add a small stand-in of our own for the few POS-only tags that matter most (`s-tile`, `s-pos-block`). Stamp the frame "Approximate preview, not the POS app", the same way phase one's save bar says "Preview stand-in". The real proof stays on a device, through `shopify app dev` and a QR code. Do not promise Hasham or the team a faithful live preview. Shopify does not offer one, so we cannot.

**What from phase one does not apply to POS.** Tailwind, the registry's components, the `--es-*` tokens and the `use-wc` hooks. None of them can run in a POS extension. Details are in the table below.

**How an agent checks POS code with Shopify's Dev MCP.** Call `validate` with `api: "pos-ui"`, the code, the version `2026-10` and the exact `extensionTarget` (for example `pos.home.tile.render`). It catches made-up components, props and prop values for that target. I read this from the package source. I could not run it (see "Not verified").

## Evidence

### 1. Which components and API version

- The current stable API version is **2026-10**. A release candidate, 2027-01, exists. The Dev MCP lists POS UI versions 2025-07, 2025-10, 2026-01, 2026-04, 2026-07, 2026-10 and the 2027-01 candidate ([`@shopify/dev-mcp` 1.19.6, `dist/index-_yJGelhG.js`, the `pos-ui` catalog entry](https://www.npmjs.com/package/@shopify/dev-mcp)). Shopify's docs headers for `latest` say `api_version: 2026-10` ([POS UI extensions](https://shopify.dev/docs/api/pos-ui-extensions/latest.md)).
- **Web components, written in Preact.** "POS UI extensions require a TOML configuration file and TSX (or JSX) files containing your Preact-based extension code" ([POS UI extensions](https://shopify.dev/docs/api/pos-ui-extensions/latest.md)). The extension is a function that calls `render(<Component />, document.body)` from `preact`, and it reads the global `shopify` object for APIs ([same page, tile example](https://shopify.dev/docs/api/pos-ui-extensions/latest.md)).
- **React is over.** "Version 2025-07 is the last API version to support React-based UI components. Later versions use web components" ([POS UI extensions 2025-07](https://shopify.dev/docs/api/pos-ui-extensions/2025-07.md)). From 2025-10 "Shopify recommends Preact" ([Upgrading to 2025-10](https://shopify.dev/docs/apps/build/pos/upgrading-to-2025-10.md)). `@shopify/ui-extensions-react` is stuck at 2025.7.3 on npm, and the Dev MCP only allows it for 2025-07 ([package source comment](https://www.npmjs.com/package/@shopify/dev-mcp)). The old components were built on remote-ui. The new ones are built on [remote-dom](https://github.com/Shopify/remote-dom) ([POS UI extensions](https://shopify.dev/docs/api/pos-ui-extensions/latest.md)).
- **Where the types live.** `@shopify/ui-extensions` ships the POS surface as types only. Each target has its own entry, for example `@shopify/ui-extensions/pos.home.tile.render`. There is no JavaScript that implements the components in the package. I unpacked version 2026.10.3 and checked: `build/ts/surfaces/point-of-sale/components` holds only `.d.ts` files.
- **The components.** 40 tags in the 2026-10 types. The docs group them ([Web components](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components.md)):
  - Actions: `s-button`, `s-clickable`, `s-link`, `s-tile`
  - Feedback: `s-badge`, `s-banner`, `s-modal`, `s-spinner`
  - Forms: `s-choice-list` (with `s-choice`), `s-date-field`, `s-date-picker`, `s-date-spinner`, `s-email-field`, `s-number-field`, `s-search-field`, `s-switch`, `s-text-area`, `s-text-field`, `s-time-field`, `s-time-picker`
  - Layout: `s-box`, `s-divider`, `s-empty-state`, `s-heading`, `s-page`, `s-pos-block`, `s-pos-list`, `s-scroll-box`, `s-section`, `s-stack`, `s-tabs` (with `s-tab`, `s-tab-list`, `s-tab-panel`), `s-text`
  - Media: `s-embed`, `s-icon`, `s-image`, `s-qr-code`
- **New in 2026-10:** `s-pos-list`, a virtualized list with custom row templates ([changelog](https://shopify.dev/changelog/posts/pos-ui-extensions-2026-10-adds-s-pos-list-a-virtualized-list-with-custom-row-templates.md)). It matters for the list template.
- **Minimum POS app version for web components:** 10.19 ([Web components](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components.md)).
- **POS narrows the shared components.** For example, POS `s-button` accepts `variant` of `auto`, `primary` or `secondary` only, where the admin button (`@shopify/polaris-types` 2.0.0) also has `tertiary`. I read both type files. So admin knowledge does not carry over one to one, and the Dev MCP check matters.
- **Targets decide the components.** Block targets render `s-pos-block`, tile targets render `s-tile`, and so on ([Apps in POS](https://shopify.dev/docs/apps/build/pos.md), [Targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets.md)). 23 targets: tile, home modal, and block, menu item and modal targets on cart line item, customer, draft order, order, product, post-purchase and register screens, plus the invisible `pos.app.ready.data`.

### 2. The preview experiment

**What I did.** I wrote a plain HTML file that loads `https://cdn.shopify.com/shopifycloud/polaris-2.js` (919,721 bytes, the same script phase one's gallery loads). It put 7 groups of tags in 360 px frames. I opened it in headless Chromium through Playwright and read `customElements.get(tag)` for each tag. I took a screenshot after 4 seconds. I deleted the experiment files afterwards.

**Which tags the script defines.** I extracted all 40 POS tags from the 2026.10.3 types and searched the script. It defines 28. It does not define these 12: `s-tile`, `s-pos-block`, `s-pos-list`, `s-tabs`, `s-tab`, `s-tab-list`, `s-tab-panel`, `s-qr-code`, `s-embed`, `s-date-spinner`, `s-time-field`, `s-time-picker`. I confirmed in the browser: `customElements.get()` is `undefined` for all of those I tested, and `defined` for the shared ones.

**What I saw.**

- `<s-tile heading="My app" subheading="Hello world!">` rendered **nothing**. It measured 0 by 0 pixels. The frame was empty.
- `<s-pos-block>` rendered as an empty block, and its `s-box` and `s-text` children showed as plain text "Loyalty: 120 points". It has no POS block look, no heading and no action button.
- `<s-pos-list>` and `<s-tabs>` flattened to loose text ("Row", "APanel"). No tabs, no list.
- The shared tags did render properly: `s-button`, `s-badge`, `s-banner`, `s-text-field`, `s-switch`, `s-stack`, `s-page`, `s-section`. They looked like the web admin: a black pill button, a lime badge, a cyan banner, a very large page heading and padding. That is not the POS app's native look. Shopify says POS components "render optimized interfaces for retail workflows in the POS app on iOS and Android" ([Web components](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components.md)).

**So.** Loading Shopify's script gives a true preview of nothing. It gives an admin-styled approximation of the 28 shared tags. A frame around it can show structure, order, copy and states. It cannot show how POS draws them.

### 3. Shopify's own preview and test tooling

- **On a device.** `shopify app dev` serves the extension over a Cloudflare tunnel. Press `p` for the Dev Console, open the **Mobile** link, scan the QR code with a phone or tablet that has the POS app signed in to a dev store ([Getting started](https://shopify.dev/docs/apps/build/pos/getting-started.md)). The POS Dev Console in the app can "preview targets without needing to tap through to target locations" ([Development and debugging](https://shopify.dev/docs/apps/build/pos/debugging.md)). Shopify names no browser preview for POS in any of these pages.
- **Unit tests, no pictures.** `@shopify/ui-extensions-tester` 2026.10.x gives typed mocks of the `shopify` global and runs in jsdom with vitest. It needs API version 2025-10 or later. It checks behaviour, not looks ([README](https://github.com/Shopify/ui-extensions/blob/2026-10/packages/ui-extensions-tester/README.md), [example suite](https://github.com/Shopify/ui-extensions/tree/2026-10/examples/testing/point-of-sale-testing-example)). The docs say testing "requires a development store and the Shopify POS app on any mobile or tablet device" ([POS UI extensions, Local testing](https://shopify.dev/docs/api/pos-ui-extensions/latest.md)).
- **Debugging.** Chrome DevTools through `chrome://inspect` on Android, Safari's Develop menu on iOS. Dev stores only ([Development and debugging](https://shopify.dev/docs/apps/build/pos/debugging.md)). An Android Studio emulator is named as an option. An iOS simulator is not named.

### 4. Options for the gallery's preview, ranked

1. **Approximate preview, clearly labelled (recommended).** A POS-sized frame in an iframe, as phase one does. Load `polaris-2.js` for the 28 shared tags. Render the template with Preact. Add a `shopify` stand-in (toast, `action.presentModal`, storage), the same idea as the existing `app-bridge-stand-in.ts`. Add small stand-ins for `s-tile` and `s-pos-block` only, because every home and block template needs them. Show the other 10 missing tags as a visible grey "not previewed" box rather than letting them vanish. Label the whole frame. I did not build this. I only proved the pieces it relies on (the script loads, the shared tags render, the POS-only tags are undefined).
2. **Code and copy only, plus a device step.** Show the template code, copy, states list and a "scan to preview on your device" instruction. No render. Cheapest and fully honest. Loses the "see what good looks like" value for engineers.
3. **Static screenshots from Shopify's docs.** The docs have a thumbnail per component. They are Shopify's assets, they only show single components, and the docs pages say nothing about reuse. Not recommended, and I did not check the terms.
4. **Run the real POS app in an emulator for the gallery.** Faithful, but needs a device, a dev store and a sign-in. It cannot be part of a web page. Fine as a manual review step, not a gallery feature.

### 5. What from phase one does not apply to POS

| Phase one piece | Applies to POS? | Why |
|---|---|---|
| Shopify `s-*` components first | Yes, and it is the only option | POS has only these components, in a smaller set than the admin's. |
| Tailwind | No | POS components take documented props only. They have no `class` or `style` props (`BaseElementProps` is `key`, `ref`, `slot`; I read `Box.d.ts`). "Component styling is controlled by the merchant's branding settings and can't be overridden with custom CSS" ([Using Polaris web components](https://shopify.dev/docs/api/polaris/using-polaris-web-components.md)). Spacing and layout come from props like `padding` on `s-box` and `gap` on `s-stack`. |
| The registry's own components | No | They are React, Base UI and Tailwind built on `div` and `span`. POS extensions render Shopify's custom elements, "rather than standard DOM elements like `<div>`" (same Polaris page). The bundle also cannot pass 64 KB ([POS UI extensions](https://shopify.dev/docs/api/pos-ui-extensions/latest.md)). Per that Polaris page. I did not test a `<div>` on a device. |
| `--es-*` CSS tokens | No | Nothing in a POS extension can read a CSS variable. The merchant's branding drives the look. The tokens only matter inside the gallery's own frame. |
| `use-wc` hooks (`useWcEvent`, `useWcProperty`, `useElementId`) | No | They work around React 19's handling of custom elements. POS code is Preact, and Shopify's POS examples use `onClick` and plain props directly. |
| React 19 and its hooks | No | Use `preact` and `preact/hooks`. The template code and its imports change. |
| Admin `polaris-types` package | No | Types come from `@shopify/ui-extensions`, per target. The CLI also writes a `shopify.d.ts` for the `shopify` global. |
| Phase one design rules about CSS (motion, easing, raw colours) | Mostly no | There is no CSS to write, so `check_design` rules about `transition`, `ease-in`, colours and hover gates have nothing to check. A POS `check_design` needs different checks. For example: no `div` or `style`, no `react` import, only tags valid for the target, no secrets in the bundle, and bundle size. |
| Copy rules | Yes | Words are words. Shopify's content guidelines still apply. Whether POS has its own content guidance is ticket #28's question. I did not research it. |

### 6. Dev MCP for POS (read from source, version 1.19.6)

- Tools the server registers: `learn_shopify_api`, `search_docs_chunks`, `validate` and `validate_theme` (plus `feedback`). The older name `validate_component_codeblocks` is now the part of `validate` that handles components.
- `learn_shopify_api` with `api: "pos-ui"` comes first. Its description says it returns a `conversationId` that the other tools need.
- `validate` takes `api: "pos-ui"`, `code` (blocks with `content` and `language` of `tsx` or `jsx`), `version` (optional, defaults to the latest stable) and `extensionTarget`. `extensionTarget` is required for extension surfaces, because "the extension target determines which components and APIs are available". It says it catches "hallucinated components, props, and prop values" and tells the agent to "generate, validate, fix, re-validate until clean" ([package source](https://www.npmjs.com/package/@shopify/dev-mcp)).
- Pass whole units: the JavaScript outside the `return` and the components inside it.
- Install: `claude mcp add --transport stdio shopify-dev-mcp -- npx -y @shopify/dev-mcp@latest`, or the Shopify AI Toolkit plugin, which bundles it ([Shopify AI Toolkit](https://shopify.dev/docs/api/ai-toolkit.md)).
- Telemetry: published builds send tool inputs and results to Shopify. The package documents an opt-out file and environment variables (`@shopify/dev-mcp` README). Worth telling the team, since agents send code to it.
- Because it validates only per target, Polish's `get_template` for POS should return the target (for example `pos.home.tile.render`) so the agent can pass it straight to `validate`.

## Not verified

- **I did not run the Dev MCP.** I tried to start it locally to validate sample POS code, and the run was blocked by my environment's permission check, so I did not retry it another way. Everything in section 6 is read from the package source and Shopify's docs, not from a run. Whether it catches a wrong tag on a given target is unconfirmed.
- **Real POS look and device sizes.** I did not run the POS app. I have no figures for the POS screen sizes (phone and tablet widths) a frame should use. I would use phone and tablet widths from a real device, not a guess.
- **That `<div>` fails in a POS extension.** The Polaris page says extensions use Shopify's elements rather than standard DOM elements. I did not test it on a device.
- **Shopify's terms on using the docs' thumbnail images.** Not checked.
- **A Preact render of a real template inside the gallery iframe.** I tested only the script and the tags, not the full rendering path in option 1.
- **Whether `polaris-2.js` will add POS tags later.** It lacks them today. The script version I read starts with hash `6e07695b`.

## Open questions for Hasham

1. Is an approximate preview, clearly labelled, worth building for POS? It shows structure, copy and states, but not how POS really draws them. The alternative is no render at all, only code, copy and a "preview on your device" step. I would build the approximate one, small: a frame, the shared tags, and stand-ins for the tile and the block.
2. Should the POS templates be written in Preact, as Shopify now requires, even though the admin templates are React? I see no choice, because React stopped at 2025-07. The consequence is that a template's code does not run in the gallery as plain React. The gallery needs the Preact iframe described above.
3. Should Polish pin POS to API version 2026-10 and plan a move to 2027-01 when it is stable? I would pin 2026-10 and list the version in every template.
4. Do you want the POS `check_design` to be its own set of checks (no `div`, no `style`, only tags valid for the target, bundle under 64 KB)? The admin `check_design` rules about CSS do not fit POS, so I would make it a separate set, chosen by surface. Ticket #31 decides how.
