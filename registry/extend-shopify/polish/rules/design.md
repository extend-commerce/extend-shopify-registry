# Design rules

Rules for how a page looks and moves: Emil Kowalski's principles adapted to the Shopify admin (DES), Shopify's visual design, accessibility, trust and Built for Shopify requirements. They apply to registry components and our own layout. Shopify `s-*` components are never restyled.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## DES-01

- Check: review
- Rule: Match motion to how often merchants see it. Daily-use screens get little motion, and keyboard-triggered actions get none.
- Reason: The admin is a daily tool. Motion that pleases once is a tax on the hundredth use.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills)

## DES-02

- Check: review
- Rule: Give every animation a purpose tied to something the merchant just did: feedback, a state change or a spatial link.
- Reason: Built for Shopify 4.3.3 rejects animation that is unrelated to a merchant action.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## DES-03

- Check: lint
- Rule: Use ease-out for entrances. Never use ease-in.
- Reason: Ease-in starts slowly, so the interface feels like it is lagging behind the merchant's click.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills)

## DES-04

- Check: lint
- Rule: Animate named properties (`transform`, `opacity`, colour). Never write `transition: all`.
- Reason: `all` animates properties nobody meant to animate and can trigger layout work.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills)

## DES-05

- Check: lint
- Rule: Never enter from `scale(0)`. Make exits faster than entrances.
- Reason: Nothing in the real world appears from nothing, and a quick exit keeps the merchant moving.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills)

## DES-06

- Check: review
- Rule: Use CSS transitions, not keyframe animations, for anything that can be toggled quickly.
- Reason: A transition retargets from where it is when interrupted. A keyframe animation restarts.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills), [Emil Kowalski, interrupt-ui](https://github.com/emilkowalski/skills)

## DES-07

- Check: review
- Rule: Never lock the UI during an animation. Change state on the click, not when the animation ends.
- Reason: Merchants keep clicking and typing. The interface must keep up with them.
- Source: [Emil Kowalski, interrupt-ui](https://github.com/emilkowalski/skills)

## DES-08

- Check: review
- Rule: With reduced motion on, keep opacity and colour changes and drop movement (`transform`, `filter`). Do not copy `s-switch`, which ignores the preference.
- Reason: `s-popover` and `s-modal` do the same. Movement can make some merchants ill, and a fade does not.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills), [Emil Kowalski, apple-design](https://github.com/emilkowalski/skills), [How fast Shopify's components move (ticket 14)](https://github.com/extend-commerce/extend-shopify-registry/issues/14)

## DES-09

- Check: lint
- Rule: Gate hover effects behind `@media (hover: hover)`. Tailwind v4's `hover:` variant already does this. Add `and (pointer: fine)` where only a precise pointer should see the effect.
- Reason: On touch screens a hover style sticks after a tap.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills)

## DES-10

- Check: review
- Rule: Treat layout shift as a bug. Reserve space, size media, use `tabular-nums`, keep a skeleton the exact size of its content, and never fade to hide a jump.
- Reason: Built for Shopify 2.1.2 requires a Cumulative Layout Shift of 0.1 or less.
- Source: [Emil Kowalski, fix-layout-shift](https://github.com/emilkowalski/skills), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## DES-11

- Check: review
- Rule: Test with worst-case data: long names, empty values, one item and 1,000 rows.
- Reason: Real merchants' data is never as tidy as sample data.
- Source: [Emil Kowalski, break-ui](https://github.com/emilkowalski/skills)

## DES-12

- Check: review
- Rule: Choose truncate, wrap or middle-truncate for each text field on purpose. Never truncate numbers.
- Reason: A cut-off number reads as a different number.
- Source: [Emil Kowalski, break-ui](https://github.com/emilkowalski/skills)

## DES-13

- Check: review
- Rule: Prefer good defaults to options, and handle edge cases without asking the merchant.
- Reason: Every option is a decision the merchant has to make.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills)

## DES-14

- Check: review
- Rule: Keep a dashboard's motion crisp and fast.
- Reason: A dashboard is read and acted on quickly. Slow motion is in the way.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills)

## DES-15

- Check: review
- Rule: Turn every design correction from review into a rule with a reason. Prefer a script check to a sentence.
- Reason: A correction made once and not written down gets made again.
- Source: [Emil Kowalski, learn-taste](https://github.com/emilkowalski/skills)

## DES-16

- Check: review
- Rule: Build custom primitives on Base UI.
- Reason: The registry combobox already does, and it keeps behaviour and accessibility consistent.
- Source: [Emil Kowalski, pick-ui-library](https://github.com/emilkowalski/skills)

## DES-17

- Check: lint
- Rule: Keep motion at 100 to 150 ms by default, and up to 250 ms for a panel that enters, such as a popover. Never 400 ms. Use `cubic-bezier(.19,.91,.38,1)` by default, and `cubic-bezier(.2,.8,0,1)` only beside `s-button` or `s-modal`.
- Reason: Measured on Shopify's own components: checkbox 100 ms, switch colour 100 ms, banner fade 100 ms, modal 150 ms, popover 250 ms. Only the button (400 ms) is slower.
- Source: [How fast Shopify's components move (ticket 14)](https://github.com/extend-commerce/extend-shopify-registry/issues/14), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## DES-18

- Check: review
- Rule: A press scale of 0.97 is allowed on registry buttons. Skip it where the button would no longer match `s-button`.
- Reason: `s-button` presses to 0.97, so a registry button that does the same sits beside it without a mismatch.
- Source: [How fast Shopify's components move (ticket 14)](https://github.com/extend-commerce/extend-shopify-registry/issues/14)

## DES-19

- Check: review
- Rule: Keep a popover's transform origin at its trigger, and prefer a plain fade to a scale.
- Reason: A plain fade is the quietest motion and matches the admin's restraint.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills)

## DES-20

- Check: review
- Rule: Use springs only for direct drag, such as reordering, and never with a bounce.
- Reason: Bounce draws attention to the interface. Emil himself says to avoid it in most UI.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills), [Emil Kowalski, apple-design](https://github.com/emilkowalski/skills)

## DES-21

- Check: review
- Rule: Use blur to hide a crossfade rarely, at 2px at most, and change opacity first.
- Reason: Blur is a showpiece effect. The admin uses flat surfaces.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills)

## DES-22

- Check: review
- Rule: Use Shopify's own loading first: `loading` on `s-table` and `s-button`, and `s-spinner` for sections. Use a skeleton only inside a registry component.
- Reason: Shopify documents these loading states and lists no skeleton component.
- Source: [Spinner, table and button documentation](https://shopify.dev/docs/api/app-home/latest/web-components/feedback-and-status-indicators/spinner)

## DES-23

- Check: review
- Rule: After onboarding, show one quiet confirmation. No confetti.
- Reason: Only motion tied to a merchant action is allowed, and Built for Shopify 4.3.3 rejects attention-seeking motion.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## DES-24

- Check: review
- Rule: Vary layout and interaction between prototype variants, not the look.
- Reason: Polaris sets the look, and density must stay fixed within a page.
- Source: [Emil Kowalski, prototype](https://github.com/emilkowalski/skills)

## DES-25

- Check: review
- Rule: Keep friction at the human approval of rules and templates, and remove it everywhere else.
- Reason: Polish exists to remove routine friction. The approval is the one place friction is worth it.
- Source: [AI for UI, mental models](https://aiforui.dev/mental-models)

## DES-26

- Check: review
- Rule: Don't build swipe, momentum, rubber-banding or pointer-capture drag.
- Reason: Shopify owns the overlays, and the admin pages have no drag surfaces.
- Source: [Emil Kowalski, apple-design](https://github.com/emilkowalski/skills), [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills)

## DES-27

- Check: lint
- Rule: Don't use translucent materials or `backdrop-filter`.
- Reason: Admin surfaces use flat Shopify tokens, and Shopify asks common components to stay consistent with the admin.
- Source: [Emil Kowalski, apple-design](https://github.com/emilkowalski/skills), [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## DES-28

- Check: lint
- Rule: Don't animate anything on page load, and don't stagger entrances.
- Reason: Built for Shopify 4.3.3 rejects large elements that animate in on load.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## DES-29

- Check: review
- Rule: Don't wiggle, pulse or otherwise move to get attention.
- Reason: Built for Shopify 4.3.3 rejects it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## DES-30

- Check: review
- Rule: Don't set custom type tracking or leading. Use `s-text`.
- Reason: Polaris text sets the type, and a custom scale breaks the hierarchy.
- Source: [Emil Kowalski, apple-design](https://github.com/emilkowalski/skills), [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## DES-31

- Check: review
- Rule: Don't use Sonner for toasts. Use the admin's Toast API from App Bridge.
- Reason: The admin has its own toast, and a second one looks out of place.
- Source: [Emil Kowalski, pick-ui-library](https://github.com/emilkowalski/skills)

## DES-32

- Check: review
- Rule: Don't add showpiece effect libraries: motion library, NumberFlow, Cobe, Liveline, 3D, clip-path tabs or hold-to-delete.
- Reason: They are brand effects. Shopify's modal already handles destructive confirmation.
- Source: [Emil Kowalski, pick-ui-library](https://github.com/emilkowalski/skills), [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills)

## DES-33

- Check: review
- Rule: Don't add a tooltip warm-up delay.
- Reason: `s-tooltip` is Shopify's, and its timing is not ours to change.
- Source: [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills)

## DES-34

- Check: review
- Rule: Don't get caught up in the hype around AI tools.
- Reason: A working belief rather than a UI rule. It is kept so that the nine rules that do not fit match the design rules decision.
- Source: [AI for UI, mental models](https://aiforui.dev/mental-models)

## DES-35

- Check: lint
- Rule: Use `--es-*` tokens, or a Shopify component, for colour. Never write a raw colour value such as a hex code, `rgb()` or `hsl()`.
- Reason: The tokens are extracted from Shopify's own components, so registry pieces follow the admin when Shopify changes.
- Source: [Polish phase one spec, component order](https://github.com/extend-commerce/extend-shopify-registry/issues/15), [Design guidelines](https://shopify.dev/docs/apps/design)

## DES-36

- Check: review
- Rule: Follow the component order. Use a Shopify `s-*` component wherever one exists, then a registry component, then Tailwind for layout and small custom pieces only.
- Reason: Shopify's components own the admin look. Hand-built copies drift from it.
- Source: [Polish phase one spec, component order](https://github.com/extend-commerce/extend-shopify-registry/issues/15), [Design guidelines](https://shopify.dev/docs/apps/design)

## VIS-01

- Check: review
- Rule: Use Polaris components and tokens so the app matches the admin. Avoid custom styling where a component exists.
- Reason: Shopify's app design guidelines say so. Read the source for the original wording.
- Source: [App design guidelines](https://shopify.dev/docs/apps/design), [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-02

- Check: lint
- Rule: Body text is neutral and legible (black or dark gray). Use colour roles only for status.
- Reason: Shopify's visual design guidelines say so. Read the source for the original wording.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-03

- Check: review
- Rule: Use green only for positive or completed status. Do not use it to attract attention.
- Reason: Shopify's visual design guidelines say so. Read the source for the original wording.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-04

- Check: review
- Rule: Use yellow for paused, incomplete or not-urgent attention. Do not use it for announcements.
- Reason: Shopify's visual design guidelines say so. Read the source for the original wording.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-05

- Check: review
- Rule: Use orange for in-progress, pending or needs-attention status. Do not use it for "coming soon" or "under construction".
- Reason: Shopify's visual design guidelines say so. Read the source for the original wording.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-06

- Check: lint
- Rule: Use red only for errors, blocked states and destructive actions.
- Reason: Built for Shopify requirement 4.3.3. Apps are rejected for breaking it.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## VIS-07

- Check: review
- Rule: Never use colour roles to tell categories apart. Set a badge tone from status, and show categories in a neutral chip or plain text.
- Reason: Shopify's visual design guidelines say so. Read the source for the original wording.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-08

- Check: review
- Rule: Do not rely on colour alone for meaning. Pair it with text or an icon.
- Reason: Shopify's visual design guidelines say so. Read the source for the original wording.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design), [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## VIS-09

- Check: measure
- Rule: Text contrast is at least 4.5:1 (WCAG 2.1 AA).
- Reason: Built for Shopify requirement 4.1.1. Apps are rejected for breaking it.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## VIS-10

- Check: review
- Rule: The page title is the largest heading on the page. Headings are bolder, larger, or both, and never marked only by colour or underline.
- Reason: Shopify's visual design guidelines say so. Read the source for the original wording.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-11

- Check: review
- Rule: Use the `s-text` component for type so the hierarchy matches the admin.
- Reason: Shopify's visual design guidelines say so. Read the source for the original wording.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-12

- Check: review
- Rule: In any group or list, either all items have an icon or none do.
- Reason: Built for Shopify requirement 4.1.1. Apps are rejected for breaking it.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## VIS-13

- Check: review
- Rule: Use icons to clarify actions or technical terms. Use the Polaris icon component where one fits.
- Reason: Shopify's visual design guidelines say so. Read the source for the original wording.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-14

- Check: review
- Rule: Express brand with a light touch (illustration and imagery). Keep layouts and common components like cards the same as the admin.
- Reason: Shopify's visual design guidelines say so. Read the source for the original wording.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-15

- Check: review
- Rule: Keep one illustration style across the app.
- Reason: Shopify's visual design guidelines say so. Read the source for the original wording.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-16

- Check: measure
- Rule: App icon: PNG or JPG, 1200 by 1200 px, no rounded corners, artwork 10/16 to 12/16 of the width, 1/16 free margin, little text.
- Reason: Shopify's visual design guidelines say so. Read the source for the original wording.
- Source: [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-17

- Check: review
- Rule: Do not use anything that could be mistaken for Shopify: its logo, a first-party-style icon gradient, the Sidekick icon, or its "magic" purple for AI features.
- Reason: Built for Shopify requirement 4.3.5. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [Visual design guidelines](https://shopify.dev/docs/apps/design/visual-design)

## VIS-18

- Check: review
- Rule: Do not embed an external website as the app home, or make it look like your own marketing site.
- Reason: Built for Shopify requirement 3.1.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## ACC-01

- Check: review
- Rule: Every link, button, dropdown and form control works by keyboard, with a visible focus indicator. Nothing depends on hover.
- Reason: Shopify's accessibility guidelines say so. Read the source for the original wording.
- Source: [Accessibility guidelines](https://shopify.dev/docs/apps/build/accessibility)

## ACC-02

- Check: lint
- Rule: Use heading tags in order, one `h1` for the page topic. Headings are for structure, not styling.
- Reason: Shopify's accessibility guidelines say so. Read the source for the original wording.
- Source: [Accessibility guidelines](https://shopify.dev/docs/apps/build/accessibility)

## ACC-03

- Check: lint
- Rule: Use `a` for navigation and `button` for actions.
- Reason: Shopify's accessibility guidelines say so. Read the source for the original wording.
- Source: [Accessibility guidelines](https://shopify.dev/docs/apps/build/accessibility)

## ACC-04

- Check: review
- Rule: Link text alone makes the destination clear. A link that opens a new window warns about it.
- Reason: Shopify's accessibility guidelines say so. Read the source for the original wording.
- Source: [Accessibility guidelines](https://shopify.dev/docs/apps/build/accessibility)

## ACC-05

- Check: lint
- Rule: Every form field has a label. Error text is tied to its input with `aria-describedby`, and errors are announced.
- Reason: Shopify's accessibility guidelines say so. Read the source for the original wording.
- Source: [Accessibility guidelines](https://shopify.dev/docs/apps/build/accessibility)

## ACC-06

- Check: lint
- Rule: Every `img` has `alt`. Decorative images use `alt=""`.
- Reason: Shopify's accessibility guidelines say so. Read the source for the original wording.
- Source: [Accessibility guidelines](https://shopify.dev/docs/apps/build/accessibility)

## ACC-07

- Check: review
- Rule: Modals move focus in, trap it, close on Esc, and return focus to the opener.
- Reason: Shopify's accessibility guidelines say so. Read the source for the original wording.
- Source: [Accessibility guidelines](https://shopify.dev/docs/apps/build/accessibility)

## ACC-08

- Check: measure
- Rule: Touch targets on primary controls are at least 44 by 44 px.
- Reason: Shopify's accessibility guidelines say so. Read the source for the original wording.
- Source: [Accessibility guidelines](https://shopify.dev/docs/apps/build/accessibility)

## ACC-09

- Check: lint
- Rule: Use no positive `tabindex` and no `autofocus`. Media respects `prefers-reduced-motion`.
- Reason: Shopify's accessibility guidelines say so. Read the source for the original wording.
- Source: [Accessibility guidelines](https://shopify.dev/docs/apps/build/accessibility)

## ACC-10

- Check: lint
- Rule: Data tables use real table markup with header cells scoped to columns or rows.
- Reason: Shopify's accessibility guidelines say so. Read the source for the original wording.
- Source: [Accessibility guidelines](https://shopify.dev/docs/apps/build/accessibility)

## TRU-01

- Check: review
- Rule: Promotional content is dismissible, and does not come back after dismissal.
- Reason: Built for Shopify requirement 4.3.6. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## TRU-02

- Check: review
- Rule: Put promotion in a dismissible container at the bottom of the home page, or on its own page. Do not repeat the same promo on every page.
- Reason: Shopify's alerts guidelines say so. Read the source for the original wording.
- Source: [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts), [App card composition](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/app-card)

## TRU-04

- Check: review
- Surfaces: admin, pos
- Rule: No countdown timers, guilt or shame wording on buttons, or rewards for 5-star reviews.
- Reason: Built for Shopify requirement 4.3.2. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [Alerts guidelines](https://shopify.dev/docs/apps/design/user-experience/alerts)

## TRU-05

- Check: review
- Rule: No modal or popover opens on page load, after a delay, or after an unrelated action.
- Reason: Built for Shopify requirement 4.3.3. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## TRU-06

- Check: review
- Rule: No large banner or card animates in, and nothing wiggles or pulses to attract attention.
- Reason: Built for Shopify requirement 4.3.3. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## TRU-07

- Check: review
- Rule: Plan-gated features are disabled both visually and functionally, with a short subdued note saying an upgrade is needed and which tier. Plus-only features are hidden for other merchants.
- Reason: Built for Shopify requirement 4.3.7. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## TRU-08

- Check: review
- Rule: If you show another app's star rating, it matches its App Store rating.
- Reason: Built for Shopify requirement 4.3.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## TRU-09

- Check: review
- Rule: Admin extensions never show promotions, app ads or review requests.
- Reason: Shopify's app structure guidelines say so. Read the source for the original wording.
- Source: [App structure guidelines](https://shopify.dev/docs/apps/design/app-structure)

## BFS-01

- Check: measure
- Rule: Largest Contentful Paint is 2.5 s or less at the 75th percentile (needs the latest App Bridge).
- Reason: Built for Shopify requirement 2.1.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## BFS-02

- Check: measure
- Rule: Cumulative Layout Shift is 0.1 or less at the 75th percentile.
- Reason: Built for Shopify requirement 2.1.2. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## BFS-03

- Check: measure
- Rule: Interaction to Next Paint is 200 ms or less at the 75th percentile.
- Reason: Built for Shopify requirement 2.1.3. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## BFS-04

- Check: review
- Rule: Embed the app with the latest App Bridge script in the `<head>` of every document. Use ID token authentication.
- Reason: Built for Shopify requirement 3.1.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## BFS-05

- Check: review
- Rule: Primary buttons use the Polaris colour, not green or purple. Button styles match the admin.
- Reason: Built for Shopify requirement 4.1.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## BFS-06

- Check: review
- Rule: No UI that looks buggy or unpolished.
- Reason: Built for Shopify requirement 4.1.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## BFS-07

- Check: review
- Rule: If merchants customise something visual, they see a live preview, and on desktop they see the controls and the preview at the same time.
- Reason: Built for Shopify requirement 4.2.6. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements), [Layout guidelines](https://shopify.dev/docs/apps/design/layout)

## BFS-08

- Check: review
- Rule: On mobile, no content is unreachable (collapsed with no way to expand, or cut off).
- Reason: Built for Shopify requirement 4.1.2. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## BFS-09

- Check: review
- Rule: Setup of the core workflow is clear and free of bugs, and any error message makes the fix obvious.
- Reason: Built for Shopify requirement 4.2. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## BFS-10

- Check: review
- Rule: Do not overwhelm: no poorly grouped forms, walls of text, or several banners.
- Reason: Built for Shopify requirement 4.3.4. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## BFS-11

- Check: review
- Rule: If the app puts anything in a store theme, use theme app extensions so uninstall removes it cleanly.
- Reason: Built for Shopify requirement 3.2.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)

## BFS-12

- Check: review
- Rule: The app also meets the App Store requirements checklist and is audited on it when applying.
- Reason: Built for Shopify requirement 1.1.1. Apps are rejected for breaking it.
- Source: [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements)
