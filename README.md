# extend-shopify registry

Components the Shopify admin has but Polaris doesn't ship — rebuilt on
[Base UI](https://base-ui.com) and Tailwind CSS v4, pixel-matched to the
current admin design (the `<s-*>` web components era), and distributed as a
[shadcn registry](https://ui.shadcn.com/docs/registry).

**Docs & live demo:** https://extend-shopify-registry.vercel.app

The site is one app with a shared header: a home page (`/`), the registry
components and install steps (`/components`, with `/compare` linked from it),
the Polish template gallery (`/gallery`) and a page that sets up an agent
(`/setup`, built from [docs/polish-setup.md](docs/polish-setup.md)).

## Polish

Polish helps coding agents build Shopify admin pages that look and read like
the admin. Agents are fast, but they have no taste: they invent layouts Shopify
already solved and write marketing copy where the admin speaks plainly. Polish
gives them Shopify's design and copy rules, plus ours, and checks that tell an
agent exactly which rule its work breaks. An agent reaches Polish through an MCP
server that runs from this repo.

To use it in an app repo, follow the [setup guide](docs/polish-setup.md), which
the site also shows at `/setup` with the address of the site you are on. The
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
| `list-page` | Shopify's resource index as a page template (price lists as the sample domain): table with search, filters, sort, chips, bulk actions, pagination, and the loading, empty and no-matches states. Needs `use-wc`. |
| `list-page-saved-views` | Optional saved views for the list page, built the way Shopify's IndexFilters migration guide documents. |
| `detail-page` | Shopify's Details template as a page template (a price list, with invented data): breadcrumb, Duplicate and Delete, editable sections in the main column, summary and notes in the sidebar, a customers table with search and paging, and the loading, load error, no customers and save error states. Needs `use-wc`, `form-fields` and `save-bar-form`. |
| `settings-page` | Shopify's Settings template as a page template: business details, notifications, a connected account, preferences and tools, with the load and save error states. Needs `use-wc`, `form-fields` and `save-bar-form`. |
| `empty-state` | Shopify's empty state as three pages: nothing created yet (graphic, subheading, Learn more, create action), a feature that needs setup, and a table that a search or filter has emptied. Use it for pages that are not list pages. The list page has these built in. |
| `onboarding` | Shopify's Setup guide composition on a home page: at most five steps that mark themselves complete, a progress bar and count, dismiss and bring back, and one quiet confirmation with a way to remove the guide once every step is done. Needs `use-wc`. |
| `import-page` | A page for a job the app runs on its server, such as importing a CSV of price lists: file choice, upload and running progress, row errors in a paged table, and a lost connection that is not a failed import. Needs `use-wc`. |
| `form-fields` | Controlled text, number, money, select, switch and choice list fields for `s-*` forms, with an error shown under the field after blur. |
| `save-bar-form` | The App Bridge save bar for a form: `useSaveBarForm` shows the bar when values change, keeps it when a save fails, and `SaveBar` renders it. |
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
| `list_templates` | The page templates, each with when to use it and its gallery link. |
| `get_template` | A template's code (the same files `shadcn add` installs), notes, sample copy, the registry components it needs, the IDs of the rules it follows and its kept exceptions. |
| `get_rules` | Rules as markdown for a topic (`copy`, `design`, `layout`, `tables`, `forms`, `errors`, `empty states`, `onboarding`), or `checklists` for the 12 copy and 10 design questions. |
| `check_design` | Your JSX, TSX or CSS text in. Every design rule it breaks out, with the rule ID, line, column, message and fix hint. No AI model. |
| `check_copy` | Your UI strings, each with an optional role, in. Per string, every copy rule it breaks out, with the rule ID, a message and a fix hint. It also flags banned words and synonyms from an app word list. No AI model. |

The rules are `registry:file` items, so `npx shadcn add @extend-shopify/polish-rules-copy`
installs the same markdown the MCP serves. Rule files live in
`registry/extend-shopify/polish/`. Each rule has an ID, a check type (`lint`,
`review` or `measure`), a reason and its source. The banned word list is
`banned-words.json` in the same folder. Change a rule with a pull request,
then run `pnpm registry:build` (`pnpm dev` and `pnpm build` do it for you).

## Polish gallery

The gallery is at `/gallery` on the same app, under the same header as the rest of the site. Each template has a page with a
live preview in a plain frame, a desktop and mobile width switch, a state
switch (data, loading, empty or error states, worst case, as each template needs), the code with a copy
button, a "Copy prompt for your agent" button, notes and the rules it follows.
The preview is an iframe on `/gallery/<template>/preview`, because Shopify's
components answer to the viewport width. It loads `polaris-2.js`.

Templates are `registry:block` items. The list page is `list-page`, with
`list-page-saved-views` as an optional second block for apps that can store
views on a backend. The detail page is `detail-page` and the settings page is
`settings-page`. Both use the App Bridge save bar (`ui-save-bar` and
`shopify.saveBar`), which only exists inside the Shopify admin, so the gallery
installs a clearly labelled stand-in for it (`app/gallery/_lib/app-bridge-stand-in.ts`).
The templates themselves call the real API. The empty state is `empty-state`
and the setup guide on a home page is `onboarding`. The import page is
`import-page`.

A test (`lib/polish/templates/template-checks.test.ts`) runs `check_copy` over
every string the template code shows (read from the code itself, so it can't
drift) and `check_design` over every file. A flag passes only when the
template's catalogue entry lists it as a kept exception with a reason.

To add a template:

1. Add its block to `registry.json` and its code under `registry/extend-shopify/blocks/<name>/`.
2. Write its entry in `lib/polish/templates/` and add it to `registered-templates.ts`.
3. Import its built JSON in `lib/polish/built-registry.ts`.
4. Add its states to `app/gallery/_templates/preview-definitions.ts` and its renderer to `preview-renderers.tsx`.

## Development

```bash
pnpm install
pnpm dev              # docs site + demos + Polish MCP on localhost:3000
pnpm registry:build   # rebuild public/r/*.json from registry.json
pnpm test             # unit tests, plus MCP client tests against a dev server
pnpm test:e2e         # Playwright tests of the gallery (needs network for polaris-2.js)
```

Tests use [Vitest](https://vitest.dev). The `mcp` project starts its own dev
server on a free port. Set `POLISH_MCP_URL` to test a server that is already
running.

The gallery tests use [Playwright](https://playwright.dev) and start a dev
server on port 4318 (set `POLISH_E2E_PORT` to change it). Install the browser
once with `pnpm exec playwright install chromium`.

Not affiliated with Shopify. "Polaris" and the admin design belong to
Shopify; this project only helps your app match them.
