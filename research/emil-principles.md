# Which of Emil Kowalski's principles fit the Shopify admin

Answers issue #7. Read on 2026-12-10.

**Short answer.** His rules on when to animate, layout stability and ugly-data testing carry over. His numbers and springs need toning down. His gestures, materials and showpiece effects don't fit.

**One limit.** Shopify's `s-*` components own their motion and can't be restyled (USE, Styling). That section targets extensions, so I did not verify it for App Home. Our rules apply to registry components and our own layout.

## Sources

- Emil skills (github.com/emilkowalski/skills, commit 17a3441): EDE = emil-design-eng, BRK = break-ui, FLS = fix-layout-shift, PRO = prototype, APL = apple-design, INT = interrupt-ui, LT = learn-taste, PUL = pick-ui-library.
- MM = aiforui.dev/mental-models (updated 2026-12-09)
- DES = shopify.dev/docs/apps/design, plus `/visual-design` and `/layout`
- USE = shopify.dev/docs/api/polaris/using-polaris-web-components
- BFS = shopify.dev/docs/apps/launch/built-for-shopify/requirements
- WC = App Home component pages (spinner, button, table, modal), shopify.dev/docs/api/app-home/polaris-web-components/

## Carry over as they are

- Ask how often users see it: daily-use screens get little motion, keyboard actions none. Why: the admin is a daily tool. Source: EDE.
- Every animation needs a stated purpose (feedback, state change, spatial link). Why: BFS 4.3.3 rejects animation unrelated to a merchant action. Source: EDE; BFS.
- Use ease-out for entrances, never ease-in. Source: EDE, easing.
- Animate named properties (`transform`, `opacity`, colour), never `transition: all`. Source: EDE, review checklist.
- Never enter from `scale(0)`, and make exits faster than entrances. Source: EDE.
- Use CSS transitions, not keyframes, for anything toggled quickly. Source: EDE; INT, fix table.
- Never lock the UI during an animation, and change state on the click, not at animation end. Source: INT, rules 2 and 3.
- Reduced motion keeps opacity and colour changes and drops movement. Source: EDE, accessibility; APL section 14.
- Gate hover effects behind `(hover: hover) and (pointer: fine)`. Source: EDE, accessibility.
- Treat layout shift as a bug. Reserve space, size media, use `tabular-nums`, keep a skeleton the exact size of its content, and never fade to hide a jump. Why: BFS 2.1.2 requires CLS of 0.1 or less. Source: FLS; BFS.
- Test with worst-case data (long names, empty, one item, 1,000 rows). Source: BRK. Its "Demo data / Worst case" toggle fits the gallery's paste-your-JSON tables.
- Pick truncate, wrap or middle-truncate per field, and never truncate numbers. Source: BRK.
- Good defaults beat options, and edge cases are handled invisibly. Source: EDE, Sonner principles.
- A dashboard's motion should be crisp and fast. Source: EDE, cohesion.
- Turn every design correction into a rule with a reason, and prefer a lint check over a sentence. Why: matches how Polish rules should grow. Source: LT.
- Use Base UI for custom primitives. Why: the registry combobox already does. Source: PUL.

## Tone down

- Durations: keep 100 to 150 ms for registry pieces, not his 150 to 250 ms dropdown and 500 ms modal numbers. Judgment. The combobox already uses 100 ms. Source: EDE, duration table; BFS 4.3.3.
- Button press `scale(0.97)`: use it only if a registry button sits beside `s-button` and still matches it, otherwise colour change only. Why: Shopify's buttons won't squish. Source: EDE; WC button.
- Popover origin and scale: keep the trigger origin, but prefer a plain fade. Source: EDE.
- Springs: only for direct drag, such as reordering, with no bounce. Why: Emil himself says avoid bounce in most UI. Source: EDE, springs; APL section 4.
- Blur to hide crossfades: rare, 2px at most, opacity first. Source: EDE.
- Skeletons: use Shopify's own loading first (`loading` on `s-table` and `s-button`, `s-spinner` for sections), and skeletons only inside registry components. Why: Shopify documents these, and lists no skeleton component. Source: WC spinner, table, button.
- Delight: one quiet confirmation after onboarding, no confetti. Why: only motion tied to a merchant action is allowed. Source: EDE, frequency table; BFS 4.3.3.
- Prototype variants: vary layout and interaction, not look. Why: Polaris sets the look, and density must stay fixed within a page. Source: PRO, hard rule 2; DES layout.
- Friction: keep it at the human approval of rules and templates, and remove it elsewhere. Why: Polish exists to remove routine friction. Source: MM, "Invite friction".

## Doesn't fit

- Swipe, momentum, rubber-banding, pointer-capture drag. Why: Shopify owns overlays, and we have no drag surfaces. Source: APL sections 5, 6, 9; EDE, gestures.
- Translucent materials and `backdrop-filter`. Why: admin surfaces use flat Shopify tokens, and DES says keep common components consistent with the admin. Source: APL section 12; DES visual design.
- Page-load entrances and staggers. Why: BFS rejects large elements animating in on load. Source: EDE; BFS 4.3.3.
- Attention motion (wiggle, pulse). Why: BFS rejects it. Source: BFS 4.3.3.
- Custom type tracking and leading. Why: Polaris text sets type. Source: APL section 15; DES visual design.
- Sonner for toasts. Why: the admin has its own Toast API (App Bridge). Source: PUL.
- Motion library, NumberFlow, Cobe, Liveline, 3D, clip-path tabs, hold-to-delete. Why: brand effects, and Shopify's modal handles destructive confirms. Source: PUL; EDE; WC modal.
- Tooltip warm-up delay. Why: `s-tooltip` is Shopify's. Source: EDE.
- "Don't get caught up in the hype". Why: a working belief about AI tools, not a UI rule. Source: MM.

## Not verified

- Whether the "can't be overridden" styling rule holds in App Home.
- Shopify's accessibility and reduced-motion guidance (linked from DES, not read).
- Duration numbers in "Tone down" are my judgment.
