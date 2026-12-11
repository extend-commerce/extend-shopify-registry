# How the Polish MCP tools should take a surface

Research for ticket #31, part of #27. Code read at commit `07c2dec` (origin/main).

## Recommendation

Add one optional `surface` parameter to the tools whose answer changes by surface. Leave the other tools alone. When `surface` is left out, the answer is the admin answer, exactly as today.

Do not make separate tools per surface. Do not let `start_here` choose a surface for the rest of the session. The second one cannot work: Polish is stateless, and the MCP spec says a server must not keep per-connection state that changes what it offers.

Surface values are short slugs: `admin`, `pos`, later `checkout` and `customer-account`. The old value `admin app page` stays accepted as an alias for `admin`, because `list_templates` shows it in its input schema today.

### Tool inputs

| Tool | Input after phase two | Change |
| --- | --- | --- |
| `start_here` | `{ surface?: Surface }` | New optional input. Omitted: today's admin text plus a short "Other surfaces" section. |
| `list_templates` | `{ surface?: Surface }` | Omitted now means admin. Today it means "all", and "all" is only admin. |
| `get_template` | `{ name: string }` | None. Template names are unique across surfaces, so the name already says the surface. |
| `get_rules` | `{ topic: Topic \| "checklists", surface?: Surface }` | New optional input. |
| `check_copy` | `{ strings, appWordList?, surface?: Surface }` | New optional input. |
| `check_design` | `{ code, language?, surface?: Surface }` | New optional input. |
| `fill_table` | `{ template, rows, resource?, columns? }` | None. It already works from the template name, and only templates with a `fillTable` entry take it. |

`Surface` is `"admin" | "pos" | "admin app page"`. The last one is the legacy alias, mapped to `admin` in the handler. The tool list stays fixed at seven tools, in the same order, for every client.

### Rules for the answers

1. **Say which surface answered.** Every surface-aware answer starts with `Surface: pos` (or `admin`). When the agent left `surface` out, the answer ends with one line: `No surface given, so this is the admin answer. For POS, pass surface "pos".` This is the guard against a POS agent silently reading admin rules.
2. **Body unchanged for admin.** With no `surface`, the body of every answer stays identical to phase one. A test pins this with the existing examples. Only the one-line header and footer are new.
3. **A bad value teaches.** An unknown `surface` returns a tool error that lists the allowed values. See the evidence section: the SDK turns a failed enum parse into an error result the agent can read and retry.
4. **An empty answer says so.** `get_rules` with a topic that has no rules for the surface returns a message naming the topics that do, never an empty page. `check_design` for a surface with no lint checks returns "No design lint checks apply to POS. Answer the POS design checklist instead", plus the checklist pointer.
5. **Templates carry the surface into the next call.** A POS template's "Prompt for your agent" line and its `start_here` text tell the agent to pass `surface: "pos"` to `get_rules`, `check_copy` and `check_design`. The setup guide gets a POS variant of the one-line CLAUDE.md instruction.

## How rules, catalogue and gallery split

### Rule files: one file per topic, with a `Surfaces` line on each rule

- Add an optional `- Surfaces: admin, pos` line to each rule in `registry/extend-shopify/polish/rules/<topic>.md`. A rule with no line means `admin` only. Phase-one files need no edit except the shared rules (mostly copy rules), which gain `- Surfaces: admin, pos`.
- Rule IDs stay globally unique. POS-only rules take new IDs in the same topic files.
- `get_rules` filters by surface after parsing. `ruleSchema` in `lib/polish/rules/schema.ts` gets a `surfaces` field with the default `["admin"]`.
- Why this over a second set of files: copy rules (voice, grammar, banned words) are shared, and "one home per fact" matters more than file size. It also needs no new registry items and no new hand-written imports in `built-registry.ts` for rules. `RULE_TOPICS` becomes a flat superset: new POS topics are added there when #28 decides them. A topic with no rules for a surface answers with the message in rule 4.
- If #28 shows POS rules barely overlap with admin ones, separate files would also work. The tag approach still handles that case, so it is the safer pick before #28 lands.

### Checks follow the rules, not a second list

- `COPY_CHECKS` in `lib/polish/copy-check/copy-checks.ts` is keyed by rule ID. A check runs for a surface only when its rule's `Surfaces` line includes that surface. The rules file stays the only place that says which surface a rule is for.
- `DESIGN_CHECKS` in `lib/polish/check-design/design-flag.ts` is keyed the same way (`ruleId` per check), so the same filter works. Today every design check is written for admin pages: the messages talk about "Admin surfaces" and `--es-*` tokens. Whether any apply to POS depends on #29 (can a POS extension use custom CSS at all). If none do, POS gets the checklist-only answer from rule 4.
- Banned words stay shared. A banned word is slop on every surface.
- Checklists: one item per surface (`polish-checklists` stays admin, add `polish-checklists-pos`). The parser in `lib/polish/rules/checklists.ts` is unchanged. `get_rules("checklists", surface)` picks the file.

### Template catalogue

- `TemplateEntry.surface` already exists in `lib/polish/templates/catalogue.ts`. Change `TEMPLATE_SURFACES` from `["admin app page"]` to the slugs, and keep `"admin app page"` readable as the alias.
- Names stay unique across surfaces. Admin names stay as they are (`list-page`). Every other surface prefixes its names (`pos-...`). A catalogue test enforces both. The names also become shadcn registry item names, which are one flat namespace per registry (unverified for collisions, but a prefix removes the question).
- A catalogue test also checks that each template's `ruleIds` exist and apply to the template's own surface.
- `fill_table` needs nothing. POS templates opt in by setting `fillTable`, like `list-page` does.

### Gallery

- Keep flat URLs, `/gallery/<template-name>`. The names are already unique, so no routing change is needed.
- The index groups templates by surface. The preview frame is chosen from `template.surface`: today's admin-like frame for admin, whatever #29 finds for POS.
- The "Copy prompt for your agent" line comes from `buildAgentPrompt`. It adds the surface hint for non-admin templates.
- Paste-your-JSON stays on the admin list page.

## What breaks for agents using the admin tools today, and how it is avoided

| Existing call | What could break | Avoided by |
| --- | --- | --- |
| Any tool, no `surface` | Nothing, if admin stays the default | Default is admin. A test pins admin bodies byte for byte. |
| `list_templates` with `surface: "admin app page"` | Enum value removed or renamed | The label stays in the enum as an alias for `admin`. |
| `list_templates` with no input | Would start returning POS templates, if "omitted" meant "all" | Omitted means admin. |
| `get_template` with an admin name | Name taken by a POS template | Non-admin names are prefixed, and a test enforces it. |
| `get_rules` with a topic | Admin and POS rules mixed in one answer | The answer is filtered by surface. |
| Agents that cached the phase-one tool list | A new required field | None are required. Every new field is optional. |
| Unknown extra keys from older clients | Rejected as invalid | Unverified. The SDK's object schema for a raw shape strips unknown keys by default, but I did not run it. Add a test that sends an extra key. |

The real risk is the other direction: a POS agent that forgets `surface` quietly gets admin rules. Rules 1 and 5 above are the defence. A stricter option for later is to make `surface` required in a v2 once there are two or more live surfaces, and accept the one-time break then. It is not worth doing now.

## Why not the other two

### Separate tools per surface (`pos_get_rules`, `pos_check_copy`, ...)

- It doubles the tool list from 7 to 14, and 21 with checkout and customer account. Every client loads every tool description into the agent's context. The long descriptions on `check_design`, `check_copy` and `fill_table` are repeated each time.
- Every tool would carry the same input as its admin twin. A separate tool only earns its place when the inputs differ. Nothing on the current design needs that.
- It does nothing for compatibility that an optional parameter does not.
- Revisit it only if a future surface needs a different input shape, for example a checkout check that takes a target name.

### A surface chosen in `start_here`

- `createPolishServer` runs once per request. `handleMcpRequest` builds a fresh server and a stateless transport (`sessionIdGenerator: undefined`) each time. There is nowhere to hold the choice.
- The spec agrees with that design. The current page says "MCP has no protocol-level session, so a server cannot rely on implicit per-connection state to relate one tool call to the next". It also says the tool set "MUST NOT vary per-connection or as a side effect of other requests on the connection".
- The spec's own advice for state is an explicit handle returned by one call and passed to the next. A `surface` argument on each call is that idea in its simplest form.

## Evidence

### The current code (commit `07c2dec`)

- Seven tools are registered in `lib/polish/mcp/create-polish-server.ts`. Only `list_templates` takes a surface, as an optional enum of `TEMPLATE_SURFACES` (`["admin app page"]`), and it filters when given.
- `renderStartHere()` in `lib/polish/start-here.ts` takes no input and its text says "Shopify admin app pages". The component order names `s-*` components, registry components and `--es-*` tokens.
- `getRules(topic)` in `lib/polish/get-rules.ts` reads `RULES_ITEMS`, a record from topic to a hand-imported built JSON file in `lib/polish/built-registry.ts`. The rule schema (`lib/polish/rules/schema.ts`) has no surface field.
- `check_copy` runs `COPY_CHECKS`, one check per `lint` rule ID, and does not know about surfaces.
- `check_design` runs `DESIGN_CHECKS` from `lib/polish/check-design/design-flag.ts`. All eight are written for admin pages. `backdropFilter` says "Admin surfaces use flat Shopify tokens", and `rawColour` says colour comes from `--es-*` tokens.
- `fill_table` finds its template by name and requires a `fillTable` entry on it.
- `handleMcpRequest` in `lib/polish/mcp/handle-mcp-request.ts` builds a new server and transport per request. Its own comment says: "the tools keep no per-client state".
- Rule file sizes: copy 85 rules, design 84, layout 53, errors 18, tables 15, forms 15, onboarding 11, empty states 9. Adding a `Surfaces` line only where a rule is shared is a mechanical edit.

### The MCP spec

- Tools page, latest version (labelled 2026-07-28 in its own links): https://modelcontextprotocol.io/specification/latest/server/tools
  - `tools/list` "MUST NOT vary per-connection or as a side effect of other requests on the connection". It may vary by the authorization on the request.
  - Servers "SHOULD return tools in a deterministic order".
  - Tool names: 1 to 128 characters, letters, digits, `_`, `-`, `.`. Unique within a server.
  - The "Stateful Tools" section is marked non-normative: "MCP has no protocol-level session", and state goes through an explicit handle passed as an argument.
  - Errors: input validation errors "contain actionable feedback that language models can use to self-correct and retry". They are reported in the result with `isError: true`.
- The same page at 2025-06-18 lists "Invalid arguments" under protocol errors instead: https://modelcontextprotocol.io/specification/2025-06-18/server/tools. So the two versions disagree on where a bad argument goes. The SDK's behaviour below is what Polish actually does.
- The spec has no guidance on a `surface`-style parameter, on how many tools a server should expose, or on how to describe tools to a model. Everything on those points above is design judgement, not spec text.

### The TypeScript SDK

- In the v1.x branch of `modelcontextprotocol/typescript-sdk`, `src/server/mcp.ts`: `validateToolInput` throws an `InvalidParams` error on a failed parse, and the `tools/call` handler's `catch` turns every such error into `{ content: [{ type: "text", text }], isError: true }` through `createToolError`. So a wrong `surface` value comes back as a readable tool error. Source: https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/server/mcp.ts (lines near 262 to 346 when I read it).
- Unverified: the repo pins `^1.32.2`, and I read the branch head, not that exact tag. The SDK is not installed in my worktree. A test against the pinned version should confirm both the `isError` result and the unknown-key behaviour.

### POS facts used

- POS UI extensions use Preact and web components such as `s-tile`, `s-box`, `s-text` and `s-button`, with targets declared in `shopify.extension.toml` (https://shopify.dev/docs/api/pos-ui-extensions/latest.md).
- The page I read does not say whether custom CSS or HTML is allowed. I did not find it elsewhere. That is #29's question, and it decides whether POS has any design lint (see "Checks follow the rules").

## Not verified

- Whether the pinned SDK version returns tool errors for bad input in the same way as the v1.x branch head.
- Whether the SDK strips unknown input keys (an old client sending an extra field), and what JSON Schema it publishes for the enum. I did not run the server.
- Whether shadcn rejects two registry items with clashing names across surfaces. The `pos-` prefix avoids the question.
- Whether POS extensions can use custom CSS (left to #29).
- The cost of tool descriptions in an agent's context. I reasoned from the number of tools, not from a measured token count.

## Open questions for Hasham

1. If POS extensions turn out to have no custom styling, is it fine that POS gets a design checklist only, with no design lint? That is the likely outcome and it is cheap. The alternative is writing POS-only lint checks, which means finding something a script can actually catch.
2. Is it fine that a POS agent which forgets `surface` gets admin answers, with the header and footer as the only warning? I think so for now. The fix, if it bites, is to make `surface` required once checkout is live.
3. The setup guide will need a POS version of the one-line agent instruction. Do you want one line per surface, or one line that says "call start_here and pass the surface of the app you are building for"? I would write one line that works for all surfaces.
