# extend-shopify registry

Components the Shopify admin has but Polaris doesn't ship — rebuilt on
[Base UI](https://base-ui.com) and Tailwind CSS v4, pixel-matched to the
current admin design (the `<s-*>` web components era), and distributed as a
[shadcn registry](https://ui.shadcn.com/docs/registry).

**Docs & live demo:** https://extend-shopify-registry.vercel.app

## Polish

Polish helps coding agents build Shopify admin pages that look and read like
the admin. Agents are fast, but they have no taste: they invent layouts Shopify
already solved and write marketing copy where the admin speaks plainly. Polish
gives them Shopify's design and copy rules, plus ours, and checks that tell an
agent exactly which rule its work breaks. An agent reaches Polish through an MCP
server that runs from this repo.

To use it in an app repo, follow the [setup guide](docs/polish-setup.md). The
[glossary](GLOSSARY.md) defines the terms. The tools are listed under
[Polish MCP](#polish-mcp) below.

## Installation

Requires a React project with [shadcn initialized](https://ui.shadcn.com/docs/installation)
and Tailwind CSS v4.

Register the namespace once:

```bash
npx shadcn@latest registry add @extend-shopify=https://extend-shopify-registry.vercel.app/r/{name}.json
```

Then install components:

```bash
npx shadcn@latest add @extend-shopify/combobox
```

Direct URLs also work without configuration:

```bash
npx shadcn@latest add https://extend-shopify-registry.vercel.app/r/combobox.json
```

Installing a component also brings in `extend-shopify-tokens.css` (the design
token layer) and the `@base-ui/react` + `@shopify/polaris-icons` dependencies.

### Font

Inside the Shopify admin (App Home) ShopifyInter is already loaded. Outside
the admin, load the same stylesheet Shopify uses:

```html
<link rel="stylesheet" href="https://cdn.shopify.com/static/fonts/shopifyinter/v0/styles.css" />
```

## Components

| Item | Description |
| --- | --- |
| `combobox` | Composable combobox following the Base UI anatomy: search field with magnifier prefix, pinned action row, two-line options, disabled rows with suffix text, empty state, async filtering. Single-select. |
| `customer-picker` | Assembled block reproducing the admin customer picker (create-action row, customers with emails, disabled reasons). |
| `use-wc` | Hooks for driving Shopify's `s-*` web components from React: `useWcProperty` sets `value`, `checked` and `values` as DOM properties once the element is defined, and `useWcEvent` listens for Shopify's own lowercase events such as `nextpage`. Install with `npx shadcn@latest add @extend-shopify/use-wc`. |

## How fidelity works

- `scripts/extract-tokens.mjs` mines the semantic design tokens straight from
  Shopify's `polaris-2.js` CDN bundle (the semantic colors are declared as
  `--p-color-*` custom properties in its default "admin-next" theme) and
  emits `registry/extend-shopify/ui/extend-shopify-tokens.css` as `--es-*`
  variables. Re-run it when Shopify ships a design change:

  ```bash
  node scripts/extract-tokens.mjs
  ```

- Structural metrics (input height, radii, focus ring construction, the
  popover elevation shadow) are verified against live-rendered native
  components.
- The [/compare](https://extend-shopify-registry.vercel.app/compare) page
  renders the real Shopify web components next to ours; computed styles for
  the field, input, and label are identical.

## Polish MCP

Polish gives coding agents Shopify's design and copy rules. It is an MCP server
on the same Next.js app, over Streamable HTTP, at `/mcp`. Run `pnpm dev`, then
connect an agent to `http://localhost:3000/mcp`:

```bash
claude mcp add --transport http polish http://localhost:3000/mcp
```

| Tool | What it returns |
| --- | --- |
| `start_here` | The workflow, the component order and which MCP does what. Call it first. |
| `get_rules` | Rules as markdown for a topic (`copy`, `design`, `layout`, `tables`, `forms`, `errors`, `empty states`, `onboarding`), or `checklists` for the 12 copy and 10 design questions. |
| `check_design` | Your JSX, TSX or CSS text in. Every design rule it breaks out, with the rule ID, line, column, message and fix hint. No AI model. |
| `check_copy` | Your UI strings, each with an optional role, in. Per string, every copy rule it breaks out, with the rule ID, a message and a fix hint. It also flags banned words and synonyms from an app word list. No AI model. |

The rules are `registry:file` items, so `npx shadcn add @extend-shopify/polish-rules-copy`
installs the same markdown the MCP serves. Rule files live in
`registry/extend-shopify/polish/`. Each rule has an ID, a check type (`lint`,
`review` or `measure`), a reason and its source. The banned word list is
`banned-words.json` in the same folder. Change a rule with a pull request,
then run `pnpm registry:build` (`pnpm dev` and `pnpm build` do it for you).

## Development

```bash
pnpm install
pnpm dev              # docs site + demos + Polish MCP on localhost:3000
pnpm registry:build   # rebuild public/r/*.json from registry.json
pnpm test             # unit tests, plus MCP client tests against a dev server
```

Tests use [Vitest](https://vitest.dev). The `mcp` project starts its own dev
server on a free port. Set `POLISH_MCP_URL` to test a server that is already
running.

Not affiliated with Shopify. "Polaris" and the admin design belong to
Shopify; this project only helps your app match them.
