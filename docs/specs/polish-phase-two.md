POS was removed from Polish on 2026-12-16 because its look was built from guesses and did not match the real POS app.

Spec for Polish phase two: POS. Every decision here comes from the map, [Polish phase two: POS](https://github.com/extend-commerce/extend-shopify-registry/issues/27), and its five research tickets, #28 to #32. Phase one is [the phase one spec](https://github.com/extend-commerce/extend-shopify-registry/issues/15). Where a research note says "unverified", this spec says so too and tells the builder how to settle it.

Research notes (branches `research/pos-guidelines`, `research/pos-components`, `research/pos-screens`, `research/mcp-surfaces`, `research/pos-look`, each with one file under `docs/research/`) are inputs. Read the one a ticket touches. Do not copy their tables into this repo. Take what the ticket says and cite the source URL.

## Problem Statement

Polish phase one covers admin app pages. Our team also builds Shopify POS UI extensions: tiles on the POS home screen, menu items, blocks on native screens, and full-screen modals. Coding agents write most of that code, and they get it wrong in ways admin work never did:

- They mix two code styles. Shopify's CLI templates still carry the old React style (`Tile`, `Screen`, `Navigator`, `onPress`, from API versions 2025-07 and earlier). Current docs use Preact and `s-*` web components. A mix breaks the extension.
- They put components in a target that does not allow them. A block target allows 14 components. A menu item allows one button. One bad property replaces the whole extension with a non-descriptive error screen on the device.
- They apply admin habits that do not fit: Tailwind, CSS, registry components, page chrome, save bars, tables.
- They write copy that ignores our rules, and Shopify's POS examples do not help. They mix Title Case with sentence case and say "successfully".

Shopify has no POS design or content guidelines. The POS rules live in "Best practices" and "Limitations" blocks scattered over about 70 reference pages. Nobody on the team applies them consistently, and there is no way to look at a POS extension without a device, a dev store and a QR code. Review rounds from Hasham and Fahad are the only safety net.

## Solution

Polish gets a second surface, POS, using the same three parts as phase one.

- **Templates:** five POS extension templates, in Preact with `s-*` components, written from Shopify's own scaffolds and reference code.
- **Rules:** 169 POS rules from Shopify's POS pages, plus our admin copy rules, which apply to POS unchanged.
- **Checks:** `check_copy` runs our copy rules on POS strings. `check_design` runs new POS lint checks: allowed components per target, banned old React style, no CSS or HTML, and a few more.

Every MCP tool whose answer changes by surface takes one optional `surface` parameter. Leaving it out gives the admin answer exactly as today, plus one footer line. The agent's workflow for POS adds two Shopify Dev MCP steps: `learn_shopify_api` and `validate`.

Engineers get an approximate POS previewer in the gallery. Shopify ships no browser runtime for POS components, so Polish draws all 40 POS `s-*` tags itself, in the POS look, from Shopify's own measured screenshots. The preview is labelled approximate until someone calibrates it against a device. A device check stays the final word.

Success signal: POS pull requests from agents reach review with no comment about components, targets or copy that a Polish check could have caught, and fewer fix rounds from Hasham and Fahad on POS code. The first POS extension PR after release is the test.

## User Stories

### Agents

1. As a coding agent, I want `start_here` to give me a POS workflow when I pass `surface: "pos"`, so that I use the right MCP steps for an extension.
2. As a coding agent, I want the POS workflow to tell me to call the Shopify Dev MCP's `learn_shopify_api` with `pos-ui` and then `validate` with the exact extension target and API version 2026-10, so that I catch invented components, props and values.
3. As a coding agent, I want to list POS templates and get one with its files, each file's extension target, its locale file and its config snippet, so that I can pass each file's target to `validate`.
4. As a coding agent, I want POS rules by topic with IDs and sources, so that I read only what my task needs.
5. As a coding agent, I want to send POS strings to `check_copy` with `surface: "pos"`, so that our admin copy rules and the banned word list apply to POS too.
6. As a coding agent, I want to send POS code and its target to `check_design`, so that I learn which components the target does not allow, whether I used the old React style, and which other POS lint rules I broke.
7. As a coding agent, I want a clear answer when I leave `surface` out, so that I notice when I got admin rules while building POS.
8. As a coding agent, I want a wrong `surface` value to return an error that lists the allowed values, so that I can retry.
9. As a coding agent, I want admin calls to answer exactly as before, so that nothing I already do breaks.
10. As a coding agent, I want the POS checklists, so that I answer them before handing work back.

### Engineers

11. As an engineer, I want the gallery index grouped by surface, so that I find POS templates quickly.
12. As an engineer, I want to see each POS template drawn in the POS look, in an iPad or iPhone frame, so that I judge structure, copy and states before I open a device.
13. As an engineer, I want every state of a POS template one click away (loading, empty, error, offline, worst case), so that I see every state I need to build.
14. As an engineer, I want to tap the tile or menu item in the preview and see its modal open, so that I see the whole flow.
15. As an engineer, I want the preview to say plainly that it is approximate, so that I never mistake it for the POS app.
16. As an engineer, I want the template's code, locale file and extension config with copy buttons, so that I can paste them into my app.
17. As an engineer, I want a "copy prompt for your agent" button that includes the POS surface, so that my agent starts in the right place.
18. As an engineer, I want setup docs for POS (the one-line instruction and the Dev MCP steps), so that my agent uses Polish by default.

### Reviewers (Hasham and Fahad)

19. As a reviewer, I want POS rules and templates changed only through pull requests that either of us approves, as in phase one.
20. As a reviewer, I want every guessed number in the previewer in one file, marked as guessed, so that I know what a device screenshot would replace.
21. As a reviewer, I want a calibration page that lists each guessed value next to Shopify's own screenshot, so that calibration is quick.

### Maintainers

22. As a maintainer, I want CI to fail when `@shopify/ui-extensions` gains or loses a POS tag, prop or value that the previewer does not know, so that the preview never drifts silently.
23. As a maintainer, I want a manifest of the screenshots every measured value came from, so that I can see when Shopify changes the look.
24. As a maintainer, I want a release checklist for each new Shopify API version, with a device check, so that updates are a routine.
25. As a maintainer, I want templates type-checked against Shopify's own types for their target, so that a template can never ship with a wrong prop.

## Implementation Decisions

### Surfaces and tools

The decisions come from #31. The tool list stays at seven tools, in the same order, for every client.

**The `surface` parameter.** `Surface` is `"admin" | "pos" | "admin app page"`. The last value is the legacy alias that `list_templates` accepts today. The handler maps it to `admin`. A wrong value returns a tool error that names the allowed values. A test confirms the error text reaches the agent with the pinned SDK version (`@modelcontextprotocol/sdk` `^1.32.2`), because #31 read the SDK branch head and did not run it.

| Tool | Input after phase two |
| --- | --- |
| `start_here` | `{ surface?: Surface }` |
| `list_templates` | `{ surface?: Surface }`. Omitted now means admin. Today it means "all", and all is only admin. |
| `get_template` | `{ name: string }`. No change. POS template names are prefixed `pos-`, so the name says the surface. |
| `get_rules` | `{ topic, surface?: Surface }`. `topic` gains three POS topics (below). |
| `check_copy` | `{ strings, appWordList?, surface?: Surface }` |
| `check_design` | `{ code, language?, surface?: Surface, target?: string }`. `target` is new beyond #31. It is the extension target of the file, for example `pos.home.tile.render`. It is optional like every new field. |
| `fill_table` | No change. A POS template name returns the existing "has no fill table" error. |

**Rules for the answers**

1. Admin is the default. An answer for `surface` omitted, `"admin"` or `"admin app page"` has exactly today's body, byte for byte. Nothing new is printed inside it. This is why the printed label for admin templates stays `admin app page` (see "Catalogue").
2. A POS answer starts with the line `Surface: pos`, then a blank line, then the body.
3. When `surface` is omitted, the answer ends with one line after a blank line: `No surface given, so this is the admin answer. For POS, pass surface "pos".` This applies to `start_here`, `list_templates`, `get_rules`, `check_copy` and `check_design`. It does not apply to `get_template` and `fill_table`, which take no surface. For `start_here` with `surface` omitted, an "Other surfaces" section of one line (`POS: call start_here with surface "pos".`) goes before the footer, as #31 recommends.
4. An empty answer says so. `get_rules` with a topic that has no rules for the surface names the topics that do. `check_design` for POS with no `target` runs every check that needs no target, then says: `No target given, so the allowed components, one tile, one menu item button and target-only API checks were skipped. Pass target, for example pos.home.tile.render.`
5. POS templates carry the surface into the next call. Their "Prompt for your agent" line and the POS `start_here` text say to pass `surface: "pos"`.
6. Admin header decision: #31 asked for a `Surface: admin` header on explicit admin answers. This spec leaves it off, so admin answers stay byte-identical. The footer is the guard for a POS agent that forgot `surface`.

**Admin pin test.** Before any other change, capture the admin answer of each tool for fixed inputs (every `get_rules` topic, `start_here`, `list_templates`, `get_template` for each admin template, `check_copy` and `check_design` samples) as text fixtures in `tests/fixtures/admin-answers/`. A test asserts the answers after phase two equal the fixtures, with the footer stripped. This is the one place Polish uses golden files, because byte identity is the requirement. Phase two changes no admin rule wording. If a later admin rule edit is wanted, it updates the fixtures in its own PR.

**Updated `start_here` for POS.** `renderStartHere` takes the surface. For POS it returns:

Workflow:
1. If the app has no POS extension yet, scaffold one with the Shopify CLI (`shopify app generate extension`, choose a POS template). Do not hand-write `shopify.extension.toml`.
2. Pick a template. Call `list_templates` with `surface: "pos"`, then `get_template`.
3. Call the Shopify Dev MCP's `learn_shopify_api` with `api: "pos-ui"`. It returns a `conversationId` the other Dev MCP tools need.
4. Build from the template. Preact and `s-*` components only. API version 2026-10.
5. Validate every file with the Dev MCP's `validate`: `api: "pos-ui"`, `version: "2026-10"`, the file's exact `extensionTarget`, the code as a `tsx` block. Fix and validate again until clean.
6. Run `check_copy` on every string (the locale file's values, each with its role) and `check_design` on every file, with `surface: "pos"` and the file's `target`.
7. Answer both POS checklists. Call `get_rules` with `topic: "checklists"` and `surface: "pos"`.
8. Fix or justify every flag in the pull request.
9. Check on a device: run `shopify app dev`, open the Dev Console, scan the QR code with a phone or tablet that has the POS app signed in to a dev store. The gallery preview is approximate.

Component order for POS:
1. The `s-*` POS component that the target allows. There is nothing else.
2. No registry components, no Tailwind, no CSS, no HTML elements. Layout comes from properties such as `padding` on `s-box` and `gap` on `s-stack`.

Which MCP does what: the same three lines as admin. For POS the shadcn MCP is optional (it can install template files, see "Templates").

A note for the team, from #29: published builds of Shopify's Dev MCP send tool inputs and results to Shopify. Its README documents an opt-out. The setup guide says so.

The parameter names of `learn_shopify_api` and `validate` above were read from `@shopify/dev-mcp` 1.19.6 source. Nobody has run them. The first ticket that writes the POS `start_here` text runs both against a sample template and corrects the wording if a name differs.

### Rules

**Format.** Same file format as phase one, with these changes.

- Each rule gets an optional line `- Surfaces: admin, pos`, after the `Check` line. No line means `admin` only. `ruleSchema` gets `surfaces` (array of `admin` or `pos`, default `["admin"]`). The parser reads the line.
- Rule IDs for POS look like `POS-TGT-01`. One constant, `RULE_ID_PATTERN = /^(?:POS-)?[A-Z]{3}-\d{2}$/`, replaces the three places that hold the old pattern (`schema.ts`, `parse-rules.ts`, and the regex in `find-copy-problems.test.ts`). Admin IDs do not change.
- `get_rules` filters by surface after parsing. Rendering never prints the `Surfaces` line, so admin output stays identical.
- Each POS rule's `Rule` line is written fresh in our words, not copied from Shopify. The `Reason` names the Shopify page (for example "Shopify's POS UI extensions docs say so. Read the source for the original wording."). A rule the research marks "inferred" says "Shopify says nothing for POS. This is Polish's call, taken from admin rule XXX-nn." Each rule cites its source URL in `Source`.
- Rules are never changed in place for admin. A rule that needs a POS wording gets a POS twin and the admin rule stays admin only.

**Topics.** `RULE_TOPICS` gains `pos targets`, `pos components` and `pos device`. It stays one flat list. A topic with no rules for the asked surface returns the message from answer rule 4. Registry item names follow `getRulesItemName`: `polish-rules-pos-targets`, `polish-rules-pos-components`, `polish-rules-pos-device`. Each new item is added by hand to `built-registry.ts`, as phase one does.

**Which of the 171 candidates become rules.** The candidates are in `docs/research/pos-guidelines.md` on `research/pos-guidelines`, with check type, source and the phase one rule each relates to. Of the 171:

- 160 become rules.
- 11 do not:
  - POS-TCH-06 (design in the POS Figma kit). The kit is gone.
  - POS-CPY-03 (search placeholder). Admin rule WRD-10 is shared and has a check, so it would say the same thing twice.
  - POS-CPY-09 (casing is unresolved) and POS-CPY-10 ("successfully" in Shopify's examples). Hasham settled both: our admin copy rules apply.
  - POS-HWR-01 to POS-HWR-07 (camera, scanner, cash drawer, printing, PIN pad, session and storage behaviour). They are API behaviour, no phase two template uses them, and Shopify's API pages already say them. They fit a later agent skill. POS-HWR-08 (no secrets in the bundle) stays, renumbered `POS-TGT-11`.
- Nine rules are added from the other research notes (#29, #30) and the decisions. IDs and check types:
  - `POS-TGT-12` (lint): Preact and `s-*` only. No import from `@shopify/ui-extensions-react`, `@shopify/ui-extensions/point-of-sale`, `react` or `react-dom`. No `reactExtension`. No `onPress`. Old API versions are out of scope.
  - `POS-TGT-13` (review): context APIs give ids, not records. Fetch names, prices and history with the Direct API or the app's backend.
  - `POS-TGT-14` (review): omit the menu item target when the default menu item that POS supplies is enough.
  - `POS-MOD-16` (lint): a modal target's root is `s-page`.
  - `POS-MOD-17` (review): put modal content in `s-scroll-box` so it works on every device size.
  - `POS-NAV-06` (review): each screen runs in its own sandbox. Module variables are not shared across navigations. Pass data in navigation `state` or Storage.
  - `POS-FDB-22` (review): use `s-empty-state`. Do not hand-roll an empty or error view from a stack, an icon and a button.
  - `POS-FDB-23` (review): a long-running action shows a spinner, sets `loading` on its button and ends with a toast. POS has no progress bar.
  - `POS-CPY-11` (review): sound like Shopify POS: direct, calm, short, readable at a glance while a customer waits. This is the POS twin of admin rule VOI-01, which stays admin only.

That makes 169 POS rules: 27 lint, 137 review, 5 measure. They live in these files:

| Topic file | POS rules (ID prefixes) | Count |
| --- | --- | --- |
| `pos targets` (new) | `POS-TGT` 1 to 14, `POS-TIL` 1 to 6, `POS-NAV` 1 to 6, `POS-MOD` 1 to 17 | 43 |
| `pos components` (new) | `POS-ACT` 1 to 11, `POS-BLK` 1 to 16, `POS-LST` 1 to 13, `POS-VIS` 1 to 10, `POS-ACC` 1 to 5 | 55 |
| `pos device` (new) | `POS-TCH` (6 left), `POS-PRF` 1 to 12, `POS-OFF` 1 to 7 | 25 |
| `forms` (existing) | `POS-FRM` 1 to 15 | 15 |
| `errors` (existing) | `POS-FDB` 1 to 15, 19 to 21, 23 | 19 |
| `empty states` (existing) | `POS-FDB` 16 to 18, 22 | 4 |
| `copy` (existing) | `POS-CPY` 1, 2, 4 to 8, 11 | 8 |

POS-only rules carry `Surfaces: pos`. `POS-TCH` keeps its candidate numbers, with 06 left out (no renumbering inside a prefix, to keep research links valid). So do the other gaps.

**Check types.** Of the 38 candidate `lint` rules, 25 stay `lint` and have a check (listed under "Checks"). Thirteen are written as `review`, because no deterministic text check can catch them honestly: `POS-TGT-06`, `POS-MOD-06`, `POS-NAV-02`, `POS-LST-02`, `POS-LST-03`, `POS-LST-05`, `POS-LST-06`, `POS-LST-09`, `POS-FRM-06`, `POS-FRM-07`, `POS-CPY-07`, `POS-OFF-02`, `POS-OFF-07`. A test keeps phase one's invariant: every `lint` rule that applies to a surface has a check for that surface, so a new lint rule can never go unchecked. The five `measure` rules (`POS-TGT-09`, `POS-TCH-01`, `POS-TCH-02`, `POS-PRF-01`, `POS-PRF-05`) have no script, except `POS-TGT-09`, which the template test measures (below).

**Decided changes from phase one (Hasham, 2026-12-11).**

- POS follows our admin copy rules. Sentence case (GRM-02), no "successfully" (the banned word list), no spaced dashes (GRM-15). Shopify's POS examples that differ are examples, not rules.
- Error toasts. `POS-FDB-06` is written as: a toast is fine for a small error that staff do not need to act on, as Shopify's POS Toast API allows. An error staff must act on goes in a banner or a modal. Admin rules ERR-04, ERR-11, ERR-12 and WRD-08 stay admin only. `POS-FDB-05` and `POS-FDB-01` carry the POS toast and banner rules.
- Preact and `s-*` only. `POS-TGT-12` bans the old React style.
- POS blocks allow only 14 components (badge, box, button, date picker, date spinner, heading, icon, image, modal, pos block, section, stack, text, time picker). This is lint rule `POS-TGT-01`.

**Shared admin copy rules.** These admin rules get `- Surfaces: admin, pos` and no other change. Their checks then run for POS. The 70 rules are:

VOI-02 to VOI-13, CON-01 to CON-07, GRM-01 to GRM-27, WRD-01 to WRD-07, WRD-09 to WRD-11, WRD-21 to WRD-25, ACT-09, ACT-14, TAB-15, FRM-14, FRM-16, ERR-15, ERR-16, TRU-03, TRU-04.

They stay admin only: VOI-01 (twin: `POS-CPY-11`), CON-08 to CON-10 (links: `s-link` has no URL), GRM-28 (twin: `POS-CPY-05` to `POS-CPY-08`), WRD-08, WRD-12 to WRD-20 (filters, sort, saved views), and every non-copy admin rule (layout, tables, forms, errors, empty states, onboarding, design, Built for Shopify). The POS candidate rules restate the non-copy ones that carry over, in POS words.

The ticket that adds the `Surfaces` lines reads each of the 70 rules. If one names something only the admin has, it leaves that rule out of the shared set, writes a POS twin, and lists the case in its PR. A test confirms every ID above exists.

**The banned word list is shared.** A banned word is slop on every surface. It needs no `Surfaces` field.

**Checklists.** `polish-checklists-pos` is a new `registry:file` item, `~/polish/checklists-pos.md`, parsed by the existing checklist parser. `get_rules` with `topic: "checklists"` picks the file by surface. The questions below are a first draft for Hasham and Fahad to approve in the PR, as in phase one.

POS copy checklist (12):
1. Does each tile, menu item, modal and block heading say what will happen, in plain words?
2. Does every button start with a verb that says exactly what will happen, never "OK" or "Submit"?
3. Is there one primary action, and is it the most logical next step?
4. Does every term match the app's word list, with no synonyms for the same thing?
5. Does every error say what went wrong and how to fix it, and does an error staff must act on sit in a banner or modal, not a toast?
6. Does each empty state name the cause and the next step, with different copy for "nothing here yet" and "nothing matches"?
7. Does every confirmation name the object ("Loyalty points updated for Jane Doe")?
8. Is it free of feelings and fuss: no congratulating routine steps, no "successfully", no promised outcomes?
9. Is every sentence short enough to read at a glance?
10. Does every question we ask staff say why we are asking?
11. Does it sound like Shopify POS: direct, calm, no jokes, no idioms?
12. Does it still read right with long names, and with zero, one and many items?

POS design checklist (10):
1. Does `validate` pass for every file with its exact target, and does every component belong to that target?
2. Is every element an `s-*` component, with no HTML and no CSS?
3. Is every tappable element at least 44 by 44 pixels with 8 pixels between, using platform components?
4. Does the layout work on a phone and a tablet?
5. Does every network request have a loading state, error handling, a timeout and a fallback?
6. When the network is down, does the extension say what is unavailable and what to do?
7. Does a long list use `s-pos-list` and not a scroll box?
8. Does every operation respond in under 2 seconds with realistic data, and is the bundle 64 KB or smaller?
9. Does it hold up with worst-case data: long names, empty values, one item, 1,000 rows?
10. Has it been looked at on a device with the POS app?

### Checks

**`check_copy` for POS.** `COPY_CHECKS` stays keyed by rule ID. A check runs for a surface only when its rule's `Surfaces` line includes that surface, so the rule file stays the only place that says what applies where. For POS this means the checks behind the 70 shared rules run. The link checks (CON-09, CON-10) do not, because their rules are admin only. Strings, roles and the app word list work as today. One new copy check, for `POS-ACT-01`: a `button` string that is `OK` or `Submit` (any case) is flagged, with the fix hint "Name the action: Save customer, Process payment."

**`check_design` for POS.** The admin checks are CSS, Tailwind and motion checks. POS has no CSS and no animation, so none of the eight admin design checks (`DES-03`, `04`, `05`, `09`, `17`, `27`, `28`, `35`) run for POS. The design check keeps its `DESIGN_CHECKS` pattern, keyed by `ruleId`, with a surface filter. The POS checks live in their own folder, `lib/polish/check-pos/`, because they read JSX structure and not CSS text.

A new module, `scan-jsx-tags.ts`, reads TSX and JSX text and returns every opening tag with its name, its attributes (name plus raw value text), its parent, its position and its direct text. It is a scanner like phase one's, not a JavaScript parser. It skips `{...}` expressions by brace depth, aware of strings and template literals. It does not follow imports, variables or spread props. The tool description says so, in the same words phase one uses. It adds no dependency.

A data file, `pos-targets.ts`, holds each target, its kind (`tile`, `menu-item`, `block`, `modal`, `background`) and its allowed components. The allowed sets come from Shopify's target pages ([targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets.md) and each linked page). Facts known now: the tile target allows `s-tile` only, a menu item target allows `s-button` only, block targets allow the 14 components above, and modal targets allow 34. A drift test (below) compares the file with `@shopify/ui-extensions`. The builder first reads how the package types describe the allowed components per target. If the types do not carry it, the test compares against a committed copy of the target pages' component lists instead, and the checklist step "re-read the target pages" covers the rest. The research did not settle which of the two applies.

POS lint checks, each keyed by rule ID. "Needs target" means the check is skipped when `target` is not given.

| Rule | What the check flags | Needs target |
| --- | --- | --- |
| `POS-TGT-01` | An `s-*` tag the target does not allow. Includes any `s-*` tag outside the 40 POS tags. | yes |
| `POS-TGT-02` | More than one `s-tile`. | yes |
| `POS-TGT-03` | More than one `s-button` on a menu item target. | yes |
| `POS-TGT-08` | `shopify.navigation` or `shopify.scanner` used on a target that is not a modal action target. | yes |
| `POS-TGT-11` | Secrets in code: `shpat_`, `shpss_` or `shpca_` tokens, `sk_live_` keys, `Bearer ` followed by a long token, an assigned `apiKey`, `secret` or `token` with a long string literal. | no |
| `POS-TGT-12` | Old React style: an import from `@shopify/ui-extensions-react`, `@shopify/ui-extensions/point-of-sale`, `react` or `react-dom`; a `reactExtension(` call; an `onPress` attribute. | no |
| `POS-TIL-06` | An `s-tile` with an event attribute other than `onClick`. | no |
| `POS-ACT-04` | An `s-button` whose `onClick` is an inline `async` function, or a name declared `async` in the same file, and which has no `loading` attribute. | no |
| `POS-ACT-05` | An `s-button` with an element child. | no |
| `POS-ACT-08` | An `s-modal` with an `id` that no `s-button` or `s-clickable` in the file names in `commandFor`. | no |
| `POS-TCH-07` | An `s-stack` with a percentage size attribute and an `s-scroll-box` ancestor. | no |
| `POS-MOD-02` | An `s-modal` with no `heading`. | no |
| `POS-MOD-10` | An `s-page` with more than one child in its `secondary-actions` slot. | no |
| `POS-MOD-16` | On a modal target, a file whose rendered root is not `s-page`. | yes |
| `POS-BLK-02` | A `s-pos-block` with more than one child in its `secondary-actions` slot. | no |
| `POS-BLK-15` | An `s-icon` or `s-badge` inside an `s-text`. | no |
| `POS-FRM-09` | An `s-time-field` or `s-time-picker` with a literal `value` that is not `HH:mm:ss`. | no |
| `POS-FRM-14` | A text field with more than one child in its `accessory` slot, or one that is not a text-only button or clickable. | no |
| `POS-FDB-12` | An `s-badge` with an element child. | no |
| `POS-FDB-17` | An `s-empty-state` graphic that is not an `s-icon` with type `alert-circle`, `search` or `info`. Shopify's page also names `circle-info`, but the package has no such icon. | no |
| `POS-CPY-05` | Literal human text in code: JSX text with letters, or a literal `heading`, `subheading`, `label`, `placeholder`, `details`, `error`, `accessibilityLabel` or `title` value. Strings belong in the locale file. | no |
| `POS-VIS-03` | A `class`, `className` or `style` attribute; a `<style>` element; any element that is not an `s-*` tag or a fragment; a raw colour value. For `language: "css"`, one flag for the whole file: POS extensions take no CSS. | no |
| `POS-VIS-05` | An `s-icon` `type` literal that is not in the POS icon list. The list is a data file checked by the drift test against the package types. | no |
| `POS-ACC-01` | An `s-spinner` with no `accessibilityLabel` and no `s-text` sibling. | no |
| `POS-ACC-02` | An `s-switch` with no `label`. | no |
| `POS-ACC-03` | An `s-link` with no text child, or only an `s-icon` child, and no `accessibilityLabel`. | no |

That is 26 design checks plus the one copy check, `POS-ACT-01`, for 27 lint rules. Every flag carries rule ID, line, column, message and fix hint, rendered by the existing `renderDesignFlags`, with the POS checklist reminder: `This check covers the lint rules only. Still answer the POS design checklist (get_rules with topic "checklists" and surface "pos") and run the Shopify Dev MCP's validate.`

The checks never replace the Dev MCP. Polish catches target structure and our taste. `validate` catches invented components, props and values.

**Measured rule in a test.** `POS-TGT-09` (bundle at most 64 KB) is measured by the template test, not by an MCP tool. See "Testing Decisions".

### The POS previewer

**What it is.** A browser-side imitation of the POS app, used by the gallery. Shopify ships no browser runtime for POS components. Its own script, `polaris-2.js`, defines only 28 of the 40 POS tags, and it draws them in the web admin look. So Polish draws all 40 itself, in the POS look. The previewer is approximate. The gallery says so on every POS preview, and the calibration status is shown with it.

**Where it lives.** `app/gallery/_pos/`, split as follows. Nothing here ships to an app or into the registry.

- `look/pos-look-tokens.ts`: every colour, size, radius, type size, spacing value and device size. See "The look tokens file".
- `elements/`: one file per group of tags, each defining custom elements.
- `apis/`: the `shopify` stand-in and the `fetch` stand-in.
- `scenarios/`: one file per template. It maps a gallery state to stand-in settings and fixture data.
- `runtime/`: the extension runner and the host chrome.
- `frames/`: the iPad and iPhone frame components, in the gallery chrome.

**Elements.** Each of the 40 POS tags (list below) is a real custom element with a shadow root and the slots Shopify documents. Tags are defined once. Each element class declares a static `spec` with its properties, the allowed values of each, its events and its slots. The drift tests read `spec`.

- Actions: `s-button`, `s-clickable`, `s-link`, `s-tile`
- Feedback: `s-badge`, `s-banner`, `s-modal`, `s-spinner`
- Forms: `s-choice-list`, `s-choice`, `s-date-field`, `s-date-picker`, `s-date-spinner`, `s-email-field`, `s-number-field`, `s-search-field`, `s-switch`, `s-text-area`, `s-text-field`, `s-time-field`, `s-time-picker`
- Layout: `s-box`, `s-divider`, `s-empty-state`, `s-heading`, `s-page`, `s-pos-block`, `s-pos-list`, `s-scroll-box`, `s-section`, `s-stack`, `s-tabs`, `s-tab`, `s-tab-list`, `s-tab-panel`, `s-text`
- Media: `s-embed`, `s-icon`, `s-image`, `s-qr-code`

Rules for the elements:

- Property names, enum values and event names come from the 2026-10 types. Where the real component narrows the admin one, follow POS (for example POS `s-button` `variant` is `auto`, `primary` or `secondary` only, with no `tertiary`).
- Templates are Preact. Preact sets a property when the name is `in` the element, and it lowercases `on...` names only when the lowercase name is `in` the element. So every element defines a lowercase `on<event>` property for each event it fires (`onclick`, `oninput`, `onchange`, `onrowclick`, `onloadmore`, and so on). A test renders `onRowClick` from Preact and confirms the handler runs. This is how Preact works as far as the builder knows. The test settles it.
- Style comes from CSS variables built from the look tokens file. An element's styles may use `var(--pos-...)` and no raw colour or length (a unit test scans the files, see "Testing Decisions").
- Dark mode is the default, and a switch shows light. All 20 of Shopify's full iPad screenshots show the POS app in dark mode (#49). Light mode is kept for comparing components with Shopify's light component images.
- A property combination nobody pictured gets a plain guess in the same style, marked in the tokens file. It never gets a silent default.
- No tag renders as nothing. `s-qr-code` draws a plain QR with a quiet zone. `s-embed` draws the card with a printer glyph and grey bars. Dates and times use the wheel and calendar looks from the screenshots, drawn in HTML.

**Initial look data.** The look comes from Shopify's own images in the MIT-licensed [Shopify/ui-extensions](https://github.com/Shopify/ui-extensions) repo, commit `9e33121efd29` (branch `2026-10`, 2026-12-08): [88 POS screenshots](https://github.com/Shopify/ui-extensions/tree/9e33121efd29/packages/ui-extensions/docs/surfaces/point-of-sale/screenshots), plus the HTML example behind each component image under `packages/ui-extensions/src/surfaces/point-of-sale/components/<Name>/examples/`. Link to these images. Do not copy them into this repo. The measurements in `docs/research/pos-look.md` on `research/pos-look` are the starting values: one table of colours and one table per component, each with the image it came from. The first ticket copies the values into the tokens file with that image's path.

The palette (light mode, from pixels):

| Role | Value |
| --- | --- |
| Text | `#050506` |
| Secondary text, field labels | `#3e414c` |
| Hint text | `#818798` |
| Action blue (primary button, switch on) | `#004dff` |
| Link, secondary button text | `#003dca` |
| Secondary button fill | `#d5d7dd` |
| Field fill | `#eeeff1` |
| Border and divider | `#e0e2e6` |
| Success fill, text | `#cbf4c6`, `#356530` |
| Info fill, text | `#8fcbff`, `#0032a6` |
| Warning fill, text | `#feeecd`, `#c78705` |
| Critical fill, text | `#f7d7d4`, `#ce2717` |
| Accent tile fill, border, text | `#c2e3ff`, `#0066ff`, `#003dca` |

Sizes are in points (CSS pixels), taken from the 2x screenshots. The scale of 2 pixels per point is an assumption: the stacked buttons are 96 px tall with a 16 px gap, which is 48 and 8, and Shopify's POS performance page says 44 and 8. The scale is not the same in every image (the badge is 1.36 times larger in the stack image than in the badge image). So the builder measures each component against something known in the same image and never mixes numbers from two images. Measured so far: button height 48, radius 8, gap between stacked buttons 8; text field height 61, radius 8; search field height 48; switch 40 by 24; badge height 37, fully rounded; banner height 54, radius 8; section row pitch 41; choice row pitch 37, radio 16; tab track height 39; tile 171 by 107, radius 8; divider 1.

**The look tokens file.** `pos-look-tokens.ts` is the only place a look value is written. Each token is `{ value, basis, source, note? }`.

- `basis` is `measured` (from a Shopify screenshot), `guessed` (nobody measured it) or `device` (from a device screenshot, after calibration).
- A `measured` token names its source image path. A `device` token names a short description of the device screenshot. Device screenshots themselves are not committed unless Hasham says so (see open items).
- The file exports `CALIBRATION = { device: "none", date: null }`. Calibration changes it.
- The file exports `listGuessedTokens()` and `toCssVariables()`.
- Tokens recorded as `guessed` from the start: the spacing keywords, type sizes and weights, the font family, the toast look, the loading animation, pressed and focus states, the tile grid columns, the modal frame sizes, and device sizes. Starting guesses: `small` 8 and `base` 16 (anchored by the 8 and 16 point facts), `large` 24, `large-100` 32, `large-200` 40, `large-300` 48, `large-400` 56, `large-500` 64, `small-100` 6, `small-200` 4, `small-300` 3, `small-400` 2, `small-500` 1. Body text 17, small text 14, heading levels 28, 22, 20 and 17. Font: the system font. iPad landscape 1080 by 810, derived in #49 from the 4:3 screenshots and the measured search field and switch heights, and iPhone portrait 393 by 852. Both sizes are guessed until a device check.
- A guessed value is never written in an element file. A test fails if an element file holds a hex colour or a number with a length unit.

**The calibration page.** `/gallery/pos-look` lists every token with its basis. For each tag it shows the stand-in drawn at Shopify's docs example next to Shopify's screenshot, loaded by URL from `raw.githubusercontent.com` at the pinned commit (a link, not a copy). It lists all guessed tokens at the top. This is where Hasham's device screenshots will be compared. The page is for reviewers and is not linked from the main nav.

**Stand-ins for the POS APIs.** `apis/create-shopify-stand-in.ts` builds the global `shopify` object from a settings object, and installs it on `window` in the preview iframe only. Shapes come from the 2026-10 types, and the file uses `satisfies` against the package types where the types allow it, so a shape change shows up as a type error. A stand-in method a template does not need throws an error that names the method, so a template that calls one fails loudly. A signal is `{ value, subscribe(fn) => unsubscribe }`.

| API | Stand-in |
| --- | --- |
| `cart` | `current` signal holding a cart (`subtotal`, `taxTotal`, `grandTotal`, `currency`, `note`, `cartDiscounts`, `customer`, `lineItems`, `properties`). Working: `addLineItem`, `applyCartDiscount`, `setCustomer`, `clear`. Each change updates the signal. |
| `cartLineItem` | One line item, for the cart line targets. |
| `customer`, `order`, `draftOrder`, `product` | Ids only: `customer { id }`, `order { id, name, customerId }`, `product { id, variantId }`. The POS APIs give ids and not records. Everything else comes through the fetch stand-in. |
| `navigation` | A small stack. `navigate(url, { state })`, `back()`, `currentEntry { key, url, getState() }`, listeners for `currententrychange` and `navigatesuccess`. It does not isolate module state between screens as real POS does (`POS-NAV-06` stays a review rule). |
| `action` | `presentModal()` asks the host to open the template's modal target. |
| `toast` | `show(message)` draws a toast and hides it after 3 seconds. Look and place are guessed. |
| `storage` | In memory. `get`, `set`, `delete`, `clear`, `entries`, and a `current` signal per key. `set` rejects with a `StorageError` using the codes `RecordsCount`, `RecordSize`, `KeyType` or `KeySize`. Limits: 100 entries, about 1 MB a value. |
| `scanner` | `scannerData.current` and `sources.current` signals, `showCameraScanner()` and `hideCameraScanner()` as no-ops that set a flag. Modal targets only. No phase two template uses it. |
| `locale` | `current` signal, `en-US`. |
| `i18n` | `translate(key, variables)` reads the template's locale file, with variable and plural handling per Shopify's localization page. This API is not in the research list. `POS-CPY-05` requires strings to go through `translate()`, so the previewer needs it. The exact call (`shopify.i18n.translate`) is the builder's reading of Shopify's pattern for other surfaces. The builder reads the [localization page](https://shopify.dev/docs/apps/build/pos/localization.md) and the types first, and uses what they say. |
| `connectivity` | `current` signal: `{ internetConnected: "Connected" }` or `"Disconnected"`. Set by the `offline` state. |
| `session` | `currentSession { shopId, userId, shopDomain, locationId, currency, posVersion }`, `staffMember` signal, `getSessionToken()` (returns a fixed string, `"preview-session-token"`, never a real token), `deviceId`. |
| `device` | `name`, `registerName`, `getDeviceId()`, `isTablet()`. `isTablet()` follows the frame's device switch. |

**The `fetch` stand-in.** POS extensions read data with `fetch("shopify:admin/api/graphql.json", ...)` (Direct API access, POS 10.6 or later) or from the app's own backend. The stand-in answers the Direct API URL by GraphQL operation name from fixtures in `scenarios/`. Settings add a delay, a forced failure, or `offline`. An unknown operation, and every other URL, rejects with an error that says the preview has no network. Fixtures are invented and domain-neutral (loyalty points, tiers, gift notes, price checks) with invented names. Nothing client-specific.

**Running a template.** The template's own source files run unmodified in the preview. Nothing in a template is written for the gallery.

1. A build script, `scripts/build-pos-previews.mjs`, bundles each POS template target file with esbuild. esbuild is not in the dependency tree today. It is added as a devDependency, used at build time only, and the PR names it and what it replaces (nothing). `preact` and `@shopify/ui-extensions` are new devDependencies too, for the same build-time and test-time use. The script bundles Preact with `jsxImportSource: preact`, and writes one ES module per template to `public/gallery-pos/`. The directory is git-ignored and built by `predev` and `prebuild`, next to `registry:build`.
2. The script aliases the `preact` import to a small shim. The shim re-exports Preact, but its `render(vnode, container)` redirects `container === document.body` to the host's mount element for that target. That is the only way the preview reaches into a template's code, and it matches how POS passes `document.body`.
3. The preview page (`app/gallery/[template]/preview/page.tsx`) branches on the template's surface. For POS it renders `PosPreviewHost`, a client component. It defines the elements, installs the `shopify` stand-in with settings from the URL (`state`, `device`), draws the host chrome, loads the entry module for the first target, and calls its default export. When the template calls `shopify.action.presentModal()`, the host unmounts the entry and mounts the modal target the same way.
4. Entry modules export a default async function that calls `render(<Component />, document.body)`, as Shopify's scaffolds do. Nothing more is asked of them.

**Host chrome.** Plain React and CSS in the preview page, drawn from tokens, with placeholders labelled "Native POS". It does not copy Shopify's logo or app chrome. The host kinds are:

- Home grid, for the tile target: a navigation rail, a search bar, a grid of placeholder native tiles, and the extension's tile among them. On iPhone, two columns. The cart column shows on iPad only.
- Detail screen, for block and menu item targets: a modal card on iPad with a left column of placeholder native content (where a block sits) and a right column of native action rows (where a menu item sits). On iPhone, one column.
- Modal sheet, for modal targets: the `s-page` stand-in draws its own header (close, title, `secondary-actions` slot at the right). The close control closes the sheet.

Which host a target gets is a function of its kind. All three layouts are guesses and are marked guessed in the tokens file.

**Frames.** The gallery chrome page draws a device frame around the preview iframe. The frame is a rounded rectangle at the device's logical size from the tokens, scaled with a CSS transform to fit the page width. The device switch has two choices: iPad (landscape) and iPhone (portrait). The frame header reads `Approximate preview, not the POS app` and `Calibrated against a device: no` (from `CALIBRATION`). Both lines are in the DOM and a test asserts them.

**Drift protection.**

1. **Tag list test** (unit, runs in `pnpm test`). `@shopify/ui-extensions` is a pinned devDependency (2026.10.3 at the time of this spec; pin the exact version). The test reads the package's POS component type files and extracts every `s-*` tag. It fails when the previewer's element list differs: a missing tag, or an extra one. Today the count is 40. The builder first finds how tag names appear in the `.d.ts` files (a tag map entry, or `s-` literals) and writes the extractor in `scripts/read-pos-types.mjs`. The research did not record the method.
2. **Prop and value test** (unit). Using the TypeScript compiler API in the test only, the test reads each tag's props and the literal values of union-typed props, and compares them with that element's `spec`. It fails on a prop the stand-in lacks, or a value the type allows that the stand-in cannot draw. A short `NOT_DRAWN` list with a reason per entry is the only way past it.
3. **Target and icon tests** (unit). The test compares `pos-targets.ts` and the icon list with the package. A new target or icon fails the build until Polish knows it.
4. **Screenshot manifest.** `app/gallery/_pos/look/screenshots-manifest.json` lists each screenshot a measured token came from, with its repo path and blob SHA at the pinned commit. A unit test asserts every `measured` token's source is in the manifest. `scripts/check-pos-look.mjs` fetches the current tree of the `2026-10` branch from the GitHub API and prints changed, added and removed screenshots. It needs the network, so it runs in the release checklist and is not part of `pnpm test`. A changed SHA means the look changed. Re-measure.
5. **Release checklist** (`docs/pos-release-checklist.md`). Run it when Shopify ships an API version (about every quarter, next candidate 2027-01):
   1. Bump `@shopify/ui-extensions`. Run the unit tests (tag list, prop and value, target and icon).
   2. Read the version's changelog for POS components and targets.
   3. Run `scripts/check-pos-look.mjs`. Re-measure anything that changed.
   4. Rebuild and look at all five template previews next to Shopify's new images on the calibration page.
   5. Update `api_version` in every template's config snippet and the date in `CALIBRATION`.
   6. Run Shopify's CLI to scaffold a fresh extension and compare its files with the templates.
   7. Do one device check through `shopify app dev` with the five templates.

### Templates

**Where POS templates live.** They are not React registry blocks. They are Preact extension code that goes into an extension folder of a Shopify app, with its own `package.json`. Phase one's rule items already show the pattern that fits: a `registry:file` with an explicit `target` writes any file to any place in the project, with no import rewriting and no framework check. So:

- Each POS template is a registry item of type `registry:block` in `registry.json`, the same type phase one's templates use, so the catalogue, the gallery and the MCP read it the same way (`codeSource` points to the item name, `builtCodeItemSchema` already needs a `target` per file).
- Every file in the item has type `registry:file` and a `target` that starts with `~/extensions/<template-name>/`, for example `~/extensions/pos-smart-grid-tile/src/Tile.tsx` and `~/extensions/pos-smart-grid-tile/locales/en.default.json`. The folder name is a default. The notes tell the engineer to move the files into the extension folder the CLI created. The agent moves them in practice.
- `registry:component` is not used. It is for files that go under the app's component alias and have `@/` imports rewritten. `registry:page` is not used (shadcn skips it outside Next.js and React Router, as phase one found). Dependencies are left out of the item. `shadcn add` would put `preact` and `@shopify/ui-extensions` in the app's root `package.json`, and an extension has its own. The CLI scaffold provides both. Registry dependencies are empty: POS extensions cannot use registry components.
- `shopify.extension.toml` is not a file in the item. The CLI writes it, with a `uid` and a handle that must not be overwritten. The catalogue keeps a config snippet (targets, `api_version = "2026-10"`, capabilities) that `get_template` and the gallery show next to the code.
- Not verified: that `shadcn build` accepts a `registry:block` item made only of `registry:file` files, and that `shadcn add` works in an app that has no `components.json`. The first template ticket tests both in a scratch folder. The MCP is the primary way agents get the files, so a failure in `shadcn add` does not block anything. If `shadcn build` refuses the block shape, the fallback is `registry:item` (shadcn's generic type), and the catalogue reads that type as well. The ticket records which it used.

**Source folder.** `registry/extend-shopify/pos/<template-name>/`, with `src/` and `locales/`. This folder is excluded from the root `tsconfig.json` and the lint config (it is Preact, with other types). It gets its own `tsconfig.json` with `jsx: react-jsx`, `jsxImportSource: preact`, and the type setup the CLI writes for an extension. The builder reads what `shopify app generate extension` writes (the `shopify.d.ts` and tsconfig) in a scratch folder and copies that setup. A test type-checks every template file against `@shopify/ui-extensions` for its target.

**Localised strings.** Templates use `translate()` and ship `locales/en.default.json`. The copy check and the template test read the locale file's values. The catalogue's `sampleCopy` repeats them with roles, and a test asserts the two match.

**Catalogue.** `TEMPLATE_SURFACES` becomes `["admin", "pos"]`. The legacy `admin app page` stays readable as an alias in input parsing. A map, `SURFACE_LABELS`, keeps the printed label `admin app page` for admin entries, so `list_templates` for admin stays byte-identical. Admin entries move to `surface: "admin"` internally. `TemplateEntry` gains one optional field, required when `surface` is `pos`:

```
pos: {
  apiVersion: "2026-10";
  minimumPosVersion: string;          // from the docs of the components used
  targets: { target: string; file: string }[];
  localeFile: string;
  configSnippet: string;               // the extension toml targets section
}
```

Name rules, enforced by a catalogue test: names are unique across surfaces; every non-admin name starts with `pos-`; every `ruleIds` entry exists and applies to the entry's own surface; every `pos.targets[].target` exists in `pos-targets.ts`.

**Template output.** `get_template` for a POS template renders, in order: title, when to use, `Surface: pos`, gallery link, the agent prompt, an "Extension" section (API version, minimum POS version, a table of target and file), the config snippet, "Registry components it needs" (`None. POS extensions cannot use registry components, Tailwind or CSS.`), the install command, notes, sample copy, rules, kept exceptions, and code (each file with its target path, and the locale file as JSON). A final "Next steps" section lists the `validate` call per file with its `extensionTarget`, then `check_copy` and `check_design` with `surface: "pos"`. Admin rendering is not touched.

**The five templates.** Order and scope are Hasham's. The names below are final. Each one ships with states, notes, rule IDs and kept exceptions in its catalogue entry, and each passes both checks with a written exception for anything it keeps. Names in samples are invented and domain-neutral.

All five share these notes: Preact and `s-*` only (`POS-TGT-12`); API version 2026-10; minimum POS version 10.19 for web components (the template raises it when it uses a newer component); no CSS; data through `fetch("shopify:admin/api/graphql.json")` and ids from the context APIs; every string through `translate()`; a bad property replaces the whole extension on a device, so run `validate`.

**1. `pos-smart-grid-tile`: smart grid tile and full-screen modal.** Files: `Tile.tsx` for `pos.home.tile.render`, `Modal.tsx` for `pos.home.modal.render`. Built from Shopify's `pos_smart_grid` scaffold and the discount tutorial.
- Scenario: a tile "Apply loyalty discount" that is disabled with its reason until the cart passes a value, then opens a modal that applies a discount and ends with a toast naming the object.
- States: ready, disabled with reason, with item count, modal open, applying, applied, worst case (long heading and subheading).
- Notes: one tile per extension. Heading is action-oriented. Subheading carries live context. `itemCount` only for things staff can act on. The tile reads the cart through `shopify.cart.current.subscribe` and updates at once. Tapping calls `shopify.action.presentModal()`. The modal starts with `s-page` and puts content in `s-scroll-box`. The page's `secondary-actions` slot holds one button. Disabled tiles say why. Tiles take taps only.
- Rules (key): `POS-TGT-01` to `POS-TGT-05`, `POS-TGT-11`, `POS-TGT-12`, `POS-TIL-01` to `POS-TIL-06`, `POS-MOD-08`, `POS-MOD-10`, `POS-MOD-13`, `POS-MOD-14`, `POS-MOD-16`, `POS-MOD-17`, `POS-ACT-01` to `POS-ACT-05`, `POS-FDB-05`, `POS-FDB-07`, `POS-CPY-01`, `POS-CPY-02`, `POS-CPY-05`, `POS-TCH-01` to `POS-TCH-04`, plus shared copy rules.
- Kept exceptions: none expected.

**2. `pos-action-menu-item`: action menu item and action modal on a native detail screen.** Files: `MenuItem.tsx` for `pos.customer-details.action.menu-item.render`, `ActionModal.tsx` for `pos.customer-details.action.render`. Built from the `pos_action` scaffold and the subscriptions reference app.
- Scenario: "Update loyalty tier" on the customer screen. The modal loads the current tier through the Direct API from the customer id, then saves.
- States: menu item, modal loading, ready, working (button loading), done (toast), failed (banner), offline, worst case.
- Notes: a menu item target allows one `s-button` only. The label says what happens to this object. The menu item can be left out and POS then supplies a default one. The template ships for the customer screen. The notes carry a table that maps each other screen (cart line item, draft order, order, product, post-purchase, register) to its menu item and modal target and its context API with the fields it gives (ids only). A test asserts every target in that table exists in `pos-targets.ts`. The table is how "one template with the target as a parameter" works without a parameter in `get_template`, which keeps the #31 input (`{ name }`).
- Rules (key): everything in template 1 that applies, plus `POS-TGT-03`, `POS-TGT-13`, `POS-TGT-14`, `POS-ACT-09`, `POS-FDB-06`, `POS-FDB-08`, `POS-OFF-03`.
- Not verified: how a menu item gets its label when the `s-button` has no text (#30 could not find it). The scaffold's comments are the only evidence. The template follows the scaffold and the notes say so.

**3. `pos-detail-block`: block on a native detail screen.** File: `Block.tsx` for `pos.customer-details.block.render`. Built from the `pos_block` scaffold.
- Scenario: a loyalty block showing tier and points, with one secondary action that opens an `s-modal` for a quick confirm.
- States: data, loading, empty, error, worst case.
- Notes: the block is `s-pos-block` with a short `heading`. Only 14 components are allowed. No spinner, banner, empty state, list or text field. So loading, empty and error are plain text with a section and an icon, or the work moves to a modal. The block shows status and facts and one action. A per-screen table, as in template 2, maps the other block targets.
- Rules (key): `POS-TGT-01` (with the 14-component list), `POS-BLK-01` to `POS-BLK-09`, `POS-BLK-15`, `POS-MOD-01`, `POS-MOD-02`, `POS-MOD-04`, `POS-ACT-08`, `POS-FDB-10`, `POS-FDB-11`, `POS-FDB-15`.

**4. `pos-form-modal`: form modal.** File: `FormModal.tsx` for `pos.home.modal.render`. Built from the print tutorial and the subscriptions reference app.
- Scenario: a form that records a note and a preferred contact for a customer: a text field, an email field, a number field with a stepper, a text area, a single choice list, a date field.
- States: empty, filled, validation errors, saving (button loading), saved (toast), save failed (banner), offline, worst case (long values).
- Notes: the page's `secondary-actions` slot holds the one Save button. `required` shows no error by itself, so the template shows its own. Field labels are specific. `details` carries limits. The button has `loading` while the call runs, inside a try and catch. The toast names what changed. After saving, the template stays on the screen. Whether an API closes the modal is unverified (the ticket reads the [Action API page](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/standard-apis/action-api.md) and uses a close call if one exists).
- Rules (key): `POS-FRM-01` to `POS-FRM-14`, `POS-MOD-08`, `POS-MOD-10`, `POS-MOD-12`, `POS-MOD-15`, `POS-ACT-04`, `POS-FDB-03`, `POS-FDB-05`, `POS-FDB-08`, `POS-FDB-15`, `POS-ACC-04`, `POS-OFF-03`.

**5. `pos-list-select`: list with search, select and a second screen.** File: `ListModal.tsx` for `pos.home.modal.render`. Built from `s-pos-list` docs and the subscriptions reference app's screens.
- Scenario: find a product in a long list with a search field, tap a row, and land on a second screen that shows the choice and a confirm button.
- States: data, loading, loading more, empty (nothing yet), no matches, error with retry, offline, second screen, worst case (long names, 1,000 rows).
- Notes: `s-pos-list` is virtualized and needs POS 11.17.0. Rows have unique string ids that stay the same. Item templates sit at the top of the file, outside the component. A row is one button or static content. `s-search-field` goes in the list's `header` slot. Search debounces. Empty and error views use `s-empty-state` and a banner, not hand-rolled stacks. The offline state says what is unavailable. The second screen is a second `s-page` reached with `shopify.navigation.navigate()`. Data travels in navigation `state`. Pagination uses a cursor.
- Not verified: how the entry decides which screen to draw (a route read from `navigation.currentEntry.url`, as the research table suggests). The ticket reads the Navigation API page and the reference app's `SubscriptionScreen.tsx` first.
- Rules (key): `POS-LST-01` to `POS-LST-13`, `POS-FRM-12`, `POS-FRM-13`, `POS-NAV-01` to `POS-NAV-06`, `POS-FDB-13`, `POS-FDB-15`, `POS-FDB-16` to `POS-FDB-18`, `POS-FDB-22`, `POS-OFF-03`, `POS-PRF-06`, `POS-PRF-08`, `POS-PRF-09`.

Loading, empty and error views are states inside these templates, not templates of their own. Long-running work with progress is rule `POS-FDB-23`, not a template.

### Gallery

- The index groups templates by surface: an "Admin" heading with the five admin templates, then a "POS" heading with the five POS templates. Cards keep phase one's look. POS cards show their target kinds (for example "Tile and modal").
- URLs stay flat: `/gallery/<template-name>`. Names are unique already.
- The POS template page reuses `TemplateWorkbench`. For a POS entry:
  - the width switch (Desktop, Mobile) becomes a device switch (iPad, iPhone). The URL parameter is `device`.
  - the state switch uses the template's POS states. The page URL keeps `state` and `device`.
  - the preview frame is the POS device frame around the `PosPreviewHost` iframe.
  - the code panel shows each file with its extension target as a label, the locale file, and the config snippet (labelled "Not installed: the CLI writes this file").
  - the "Copy prompt for your agent" line is `Build this extension from Polish's <name> template: call get_template with name "<name>" on the Polish MCP, then call start_here with surface "pos" and follow it.`
  - the notes, kept exceptions and "Rules it follows" sections are unchanged.
  - the approximate-preview label is part of the frame and also a line under the preview: `This preview is approximate. Shopify's POS app draws these components natively, and Shopify offers no browser preview. Check on a device before release.`
- Paste-your-JSON stays on the admin list page only.
- The setup page and `docs/polish-setup.md` gain a POS section: the one-line agent instruction, the Dev MCP steps and its telemetry note. Per #31's third open question, the one line works for every surface: `For any Shopify UI or copy, call Polish's start_here first and pass surface "admin" or "pos" for the app you are building for.` The admin-only line from phase one stays valid and is replaced by this one in the guide.
- `GLOSSARY.md` gains: surface, target, POS template, POS look tokens, approximate preview, stand-in. Short definitions, no implementation detail.

## Testing Decisions

Test seams are the same as phase one, plus two.

- **The MCP, called the way an agent calls it** (`tests/mcp/`): an MCP client against the running app's endpoint. For each tool, with and without `surface`:
  - admin answers equal the pinned fixtures, with the footer removed (see "Admin pin test");
  - an omitted `surface` adds exactly the footer, and `start_here` adds the "Other surfaces" line;
  - `surface: "admin app page"` still works;
  - a wrong `surface` returns `isError` with the allowed values in the text (with the pinned SDK version);
  - an unknown extra input key from an older client does not break a call. #31 did not run this, so this test settles it;
  - `get_rules` for each POS topic returns POS rules and no admin rules, `copy` for POS returns shared and POS copy rules and the banned word list, and a topic with no rules for the surface returns the message that names the topics that have some;
  - `check_copy` for POS flags `OK` as a button (`POS-ACT-01`) and "Saved successfully" (banned word), and does not run link checks;
  - `check_design` for POS flags a `div` (`POS-VIS-03`), a React import (`POS-TGT-12`), a second `s-tile` (`POS-TGT-02`), a 15th component in a block (`POS-TGT-01`), and with no `target` says which checks it skipped;
  - `get_template` for each POS template returns its targets, locale file, config snippet and next steps, and the count of tools stays seven.
- **Direct tests on pure logic:** the JSX tag scanner, each POS check (a failing example and a passing example per rule, taken from the rule's own source where Shopify gives one), `RULE_ID_PATTERN`, the `Surfaces` parser, the surface filter, `pos-targets.ts` helpers, and the look tokens helpers.
- **Element tests** (jsdom): each element sets its properties, fires its events, and renders its slots. A Preact render of `onRowClick` reaches the handler. The no-raw-value scan runs over element files.
- **Stand-in tests** (jsdom): signals notify subscribers, `storage.set` rejects with each error code, the fetch stand-in answers a known operation and rejects an unknown URL, a missing method throws an error naming it.
- **Playwright** (needs network for `polaris-2.js`, as phase one's do; POS pages do not use it):
  - the gallery index shows an Admin group and a POS group;
  - a POS template page shows the frame, the approximate-preview label and the calibration line;
  - the device switch changes the frame size and `isTablet()`;
  - tapping the tile or menu item opens its modal;
  - every state of each POS template renders without a console error and shows its state's marker (a visible heading or message);
  - copy buttons work, including the agent prompt with `surface "pos"`;
  - the calibration page lists the guessed tokens.
- **Template-check test** (`pos-template-checks.test.ts`, like phase one's): for each POS template,
  - `check_copy` (surface pos) runs on the locale values and sample copy with their roles, and the banned list;
  - `check_design` (surface pos) runs on each file with its target;
  - no flag passes without a kept exception that has a reason, and no exception is kept for a lint rule nothing breaks any more;
  - the extension source type-checks against `@shopify/ui-extensions` for its target (TypeScript API, same version as the drift tests);
  - the bundle for each target, built with esbuild and minified, with Preact included and without the preview shim, is 64 KB or smaller. This measures `POS-TGT-09`. How Shopify measures the bundle is unverified, so the test uses the gzip-free minified size, the stricter reading;
  - every `ruleIds` entry exists and applies to POS;
  - every `s-*` tag in the code is allowed by its target.
- **Drift tests** (see "Drift protection"): tag list, prop and value, targets, icons, manifest.
- Good tests assert what an agent or engineer sees. They do not assert internals or snapshots, apart from the admin pin. Network and clock are stubbed.
- Prior art: phase one's `tests/mcp/mcp-endpoint.test.ts`, `lib/polish/templates/template-checks.test.ts` and `tests/e2e/gallery-*.spec.ts`.

## Out of Scope

- The visual builder, and sign-in for the team.
- Checkout and customer account surfaces. They come after POS and reuse the `surface` parameter.
- Any change to admin rule wording, admin templates or admin checks.
- Android look. Every screenshot Shopify publishes is iOS. The preview is iOS-styled.
- The 7 POS hardware and API behaviour rules (camera, scanner, cash drawer, printing, PIN pad, session, storage). A later agent skill or rule file.
- Templates that use hardware (scanner, camera, cash drawer, printing), the invisible `pos.app.ready.data` target, and post-purchase and register targets beyond the per-screen tables.
- A faithful live preview. Shopify offers none, so Polish does not promise one.
- Running Shopify's Dev MCP from Polish. Polish names it. The agent calls it.
- `@shopify/ui-extensions-tester`. It checks behaviour in jsdom. Nobody has run it in a browser.
- Any AI model call on our side.
- Anything client-specific.

## Open items

These are known and do not block the build. Each says who settles it.

1. **Device calibration (waiting on Hasham).** Hasham will send device screenshots of the POS app (iPad and iPhone, light mode, ideally a home grid with a tile, a modal with a form, a block on a customer screen, a list). A later ticket replaces `guessed` tokens with `device` ones. Until then the preview says "Calibrated against a device: no". The most useful measurements are the spacing keyword scale, text sizes, the phone layout, and the modal frame size on each device.
2. **Screenshot terms.** The screenshots sit in an MIT repo and show Shopify's app. The spec links to them and measures them. It does not copy them. The calibration page loads them by URL. Hasham should confirm that linking them from a page is fine. Trademark is a separate question from the licence.
3. **Device screenshots from Hasham in the repo.** They show the POS app. Keep them out of the repo unless Hasham says otherwise. Only measured numbers are committed.
4. **Dev MCP never run.** The `learn_shopify_api` and `validate` parameters are read from package source. The first tickets that name them run them once and correct the text.
5. **Per-target component sets and the target list.** The 23 targets and their allowed components come from the docs pages. The Shopify AI Toolkit also lists exchange, return and receipt targets that the targets page does not show. The drift tests settle what the 2026-10 package says.
6. **Facts nobody could verify:** how `s-clickable` with an icon is announced, how a page back button is controlled, whether POS tones meet contrast 4.5:1, whether a POS-only app is reviewed against Built for Shopify, which screens apps build most (the five templates follow Shopify's own scaffolds and tutorials), and the exact shape of `i18n`.
7. **Template shape for `shadcn build` and `shadcn add`.** See "Templates". The first template ticket records the outcome.

## Further Notes

- Approvals: Hasham or Fahad approve POS templates and rules, as in phase one.
- Hosting stays on Vercel. The previewer needs no server. The `public/gallery-pos/` bundles are static files.
- Shopify's component script `polaris-2.js` may add POS tags later. When it does, nothing changes: Polish does not load it for POS previews.
- A component given a bad property replaces a whole POS extension with a non-descriptive error screen on the device. That is why the workflow puts `validate` before the checks, and why a template must pass it.
- The 2x scale and the inferred sizes are the riskiest part of the previewer. The tokens file and the calibration page exist so that a device screenshot can correct them in one pass.

## Proposed tickets

Each ticket is a vertical slice: it ships something an agent or engineer can use, with its tests, and merges on its own into the integration branch `polish/phase-two`. Every PR targets `polish/phase-two` directly (no stacked PRs). A ticket starts after the tickets that block it have merged. Two tracks run in parallel: rules and checks (P1 to P5), and the previewer (P6 to P9). They meet at P10.

**P1. The `surface` parameter and rule surfaces.** Blocked by: none.
Adds `surface` to the six tools, the alias, answer rules 1 to 4, the `Surfaces` line in the rule schema and parser, `RULE_ID_PATTERN`, the surface filter in `get_rules`, checklists by surface, and `TEMPLATE_SURFACES` with `SURFACE_LABELS`. No POS content yet.
- Before any change, the admin answers are captured as fixtures in `tests/fixtures/admin-answers/`, and the pin test passes after the change.
- `surface` omitted adds the footer and, for `start_here`, the "Other surfaces" line. `surface: "admin"` and `"admin app page"` add nothing.
- A wrong `surface` returns a tool error that lists `admin`, `pos` and `admin app page`.
- A call with an extra unknown key still works (test).
- `surface: "pos"` with no POS content answers with the "no rules for this surface" and "no templates for this surface" messages, never an empty page.
- The rule parser reads `- Surfaces: admin, pos`; a rule with no line is admin only. The existing admin rule files parse unchanged.
- Tool count stays seven in the same order. `pnpm test` and the MCP tests pass.

**P2. POS copy.** Blocked by: P1.
Adds the 70 shared `Surfaces` lines, the `POS-CPY` rules in `copy.md`, the `POS-ACT-01` check, and the surface filter in `check_copy`.
- The 70 admin rules named in this spec have `Surfaces: admin, pos`. Any left out has a reason in the PR and a POS twin. A test confirms every listed ID exists.
- `get_rules` with `topic: "copy"` and `surface: "pos"` returns the shared rules, the eight POS copy rules (`POS-CPY-01`, `02`, `04`, `05`, `06`, `07`, `08`, `11`) and the banned word list. Admin output is byte-identical.
- `check_copy` with `surface: "pos"` flags `OK` and `Submit` as button text with `POS-ACT-01`. It flags "Saved successfully" through the banned list and a Title Case heading with `GRM-02`. It skips the link checks.
- Each POS copy lint rule has a failing and a passing example in tests. `POS-CPY-05` and `POS-CPY-07` are written as `lint` and `review` respectively (as in this spec). The invariant test (every applicable lint rule has a check) passes.

**P3. POS checks core and `pos targets`.** Blocked by: P1.
Adds `scan-jsx-tags.ts`, `pos-targets.ts`, the `target` input on `check_design`, the POS check routing, the `pos targets` rule file (43 rules), and the lint checks for `POS-TGT-01`, `02`, `03`, `08`, `11`, `12`, `POS-TIL-06`, `POS-MOD-02`, `10`, `16`.
- `check_design` with `surface: "pos"` runs no admin CSS check on POS code.
- The scanner reads the template-shaped code in its test (nested tags, `{...}` expressions, template literals, self-closing tags, text children). It lists the cases it does not follow in its doc comment.
- Each listed check has a failing and a passing example. A 15th component in a block target, a second tile, a React import, a missing modal heading, and a secret-shaped token each give the right rule ID, line and column.
- With no `target`, the answer names the skipped checks.
- `get_rules` with `topic: "pos targets"` and `surface: "pos"` returns the 43 rules. With `surface` omitted it returns the "no admin rules in this topic" message that names topics that have some.
- `POS-TGT-06`, `POS-MOD-06` and `POS-NAV-02` are written as `review`, as the spec says.

**P4. `pos components` and POS forms.** Blocked by: P3.
Adds the `pos components` file (55 rules), the POS rules in `forms` (15), and the checks for `POS-ACT-04`, `05`, `08`, `POS-BLK-02`, `15`, `POS-FRM-09`, `14`, `POS-VIS-03`, `05`, `POS-ACC-01`, `02`, `03`, `POS-CPY-05`.
- Each check has a failing and a passing example.
- `POS-VIS-03` flags `<div>`, `className`, `style` and a raw colour. With `language: "css"` it returns one flag for the whole file.
- `POS-CPY-05` flags literal JSX text and literal `heading` values, and passes `translate()` calls.
- `POS-VIS-05`'s icon list is a data file with its own test against the package types (the test lands with the drift tests in P6 if the package is not installed yet, and the list is checked by eye in this PR).
- `POS-LST-02`, `03`, `05`, `06`, `09` and `POS-FRM-06`, `07` are written as `review`, as the spec says.
- Forms POS rules carry `Surfaces: pos`. Admin forms output is byte-identical.

**P5. `pos device`, POS feedback, POS checklists and the POS `start_here`.** Blocked by: P3.
Adds the `pos device` file (25), POS rules in `errors` (19) and `empty states` (4), the checks for `POS-TCH-07`, `POS-FDB-12`, `POS-FDB-17`, the `polish-checklists-pos` item, and the POS text of `start_here`.
- `POS-OFF-02` and `POS-OFF-07` are written as `review`, as the spec says.
- `POS-FDB-06` is written as decided: a toast for a small error staff need not act on, a banner or modal for anything else.
- `get_rules` with `topic: "checklists"` and `surface: "pos"` returns the 12 copy and 10 design questions from this spec (as approved in the PR).
- `start_here` with `surface: "pos"` returns the nine-step workflow, the POS component order and the Dev MCP telemetry note. It names `learn_shopify_api`, `validate`, `api: "pos-ui"`, version `2026-10` and the exact target. The PR states the result of running both Dev MCP tools once against a sample, and corrects any parameter name.
- The 169 POS rules exist across the seven files, with the counts in this spec. A test checks the counts per file and that no ID repeats.

**P6. Look tokens, element base and the layout elements.** Blocked by: none.
Adds `pos-look-tokens.ts` with measured and guessed values, the screenshot manifest, the element base class, and the 15 layout tags (`s-box`, `s-divider`, `s-empty-state`, `s-heading`, `s-page`, `s-pos-block`, `s-pos-list`, `s-scroll-box`, `s-section`, `s-stack`, `s-tabs`, `s-tab`, `s-tab-list`, `s-tab-panel`, `s-text`). Also the drift tests (tag list, prop and value, targets, icons, manifest), with a `PENDING_TAGS` list that P7 and P8 empty.
- Every token has a basis. Every measured token names an image in the manifest. A test fails for a hex colour or a length unit in an element file.
- Each layout element shows its documented slots and fires its events. The `onRowClick` Preact test passes.
- The tag-list test passes with the 25 tags still in `PENDING_TAGS`. The prop and value test covers the 15.
- A temporary page, or a test render, shows the 15 elements in light mode.

**P7. Action, feedback and media elements.** Blocked by: P6.
Adds `s-button`, `s-clickable`, `s-link`, `s-tile`, `s-badge`, `s-banner`, `s-modal`, `s-spinner`, `s-embed`, `s-icon`, `s-image`, `s-qr-code`.
- Each element follows the 2026-10 types: for example `s-button` accepts `auto`, `primary` and `secondary` and not `tertiary`.
- `s-modal` opens and closes through `command` and `commandFor`. `s-icon` draws every icon name in the type list (a generic glyph for a name with no known drawing, marked guessed).
- Those 12 tags leave `PENDING_TAGS`. The prop and value test covers them. Any value left in `NOT_DRAWN` has a reason.

**P8. Form elements.** Blocked by: P6.
Adds `s-choice-list`, `s-choice`, `s-date-field`, `s-date-picker`, `s-date-spinner`, `s-email-field`, `s-number-field`, `s-search-field`, `s-switch`, `s-text-area`, `s-text-field`, `s-time-field`, `s-time-picker`.
- Fields show label, `(required)` hint, `details` and `error`, fire `input` and `change`, and keep their value as a property.
- The date and time pickers draw the calendar and wheel looks from the screenshots, as HTML.
- When P7 and P8 are both merged, `PENDING_TAGS` is gone and the tag-list test is strict at 40 tags. Whichever of P7 and P8 merges second deletes the list.

**P9. The preview runtime.** Blocked by: P6, P7.
Adds the API stand-ins, the fetch stand-in, the scenario format, the esbuild bundling script and the `preact` shim, `PosPreviewHost`, the three host chromes, and the device frames.
- A fixture extension in the test folder (a tile and a modal, not a shipped template) renders in the preview route, and tapping the tile opens the modal.
- The fixture's `render(..., document.body)` call lands in the host mount, with the stand-in `shopify` installed.
- Each stand-in has tests as listed. A missing method throws an error naming it.
- The frame shows `Approximate preview, not the POS app` and `Calibrated against a device: no`. The device switch changes the frame and `isTablet()`.
- `public/gallery-pos/` is git-ignored and built by `predev` and `prebuild`.

**P10. First POS template and POS gallery.** Blocked by: P2, P3, P4, P5, P9.
Adds `pos-smart-grid-tile`, the catalogue `pos` field, the registry items, the hand imports in `built-registry.ts`, POS rendering in `get_template` and `list_templates`, the POS template page in the gallery (device switch, states, code panel, label, agent prompt), the grouped index, the `pos-template-checks` test and the template tsconfig.
- The template appears in `list_templates` with `surface: "pos"` and `get_template` returns its two files, locale file, config snippet and next steps.
- The gallery index shows an Admin group and a POS group. The template page shows every state in the iPad and iPhone frames.
- The template passes `check_copy` and `check_design` with `surface: "pos"`, type-checks against `@shopify/ui-extensions`, and each target bundle is 64 KB or smaller.
- The PR records whether `shadcn build` accepted the item shape and whether `shadcn add` worked in a scratch app, and uses the fallback if not.
- The PR states the Dev MCP `validate` result per file. If it could not run, the PR says so.
- The Playwright tests in "Testing Decisions" for the index, the frame, the device switch, tap-to-open and states pass.

**P11. Template 2: action menu item and modal.** Blocked by: P10.
- Adds `pos-action-menu-item` with the per-screen table, and everything in "Template-check test" for it.
- The per-screen table's targets all exist in `pos-targets.ts`.
- All states render, including the offline state (the fetch stand-in forced to `offline`).

**P12. Template 3: block on a detail screen.** Blocked by: P10.
- Adds `pos-detail-block`.
- The 14-component rule holds for every state: the template-check test and the gallery states pass. A test that adds an `s-spinner` to the block fails.
- Loading, empty and error are plain text with a section and an icon.

**P13. Template 4: form modal.** Blocked by: P8, P10.
- Adds `pos-form-modal`.
- Validation, saving, saved (toast), failed (banner) and offline states render. The Save button's `loading` state is visible in the preview.
- `required` fields show the template's own error.

**P14. Template 5: list with search, select and second screen.** Blocked by: P8, P10.
- Adds `pos-list-select`.
- The list state with 1,000 rows renders without freezing the page. Tapping a row navigates to the second screen, and back returns.
- Empty, no matches, error with retry, and offline each render with the right copy and component.

**P15. Calibration page, release checklist, docs.** Blocked by: P8, P10.
- Adds `/gallery/pos-look`, `scripts/check-pos-look.mjs`, `docs/pos-release-checklist.md`, the POS section in the setup guide and setup page, and the glossary terms.
- The calibration page lists every guessed token, and shows each tag's stand-in next to Shopify's screenshot by URL.
- `check-pos-look.mjs` prints changed, added and removed screenshots against the manifest. The PR shows one run.
- The setup guide carries the single instruction line that works for every surface. The existing setup tests pass, and a new one checks the POS section.
- The PR lists everything still marked `guessed`, so Hasham's device screenshots can replace them in one pass.

**Blocking graph in short.** P1 first. P2, P3 after P1. P4, P5 after P3. P6 starts at once, in parallel with P1. P7 and P8 after P6. P9 after P6 and P7. P10 after P2, P3, P4, P5 and P9. P11 and P12 after P10. P13 and P14 after P8 and P10. P15 after P8 and P10. At most four tickets run at once in the parallel stretch (P2, P3, P6, then P4, P5, P7, P8).
