# Can the registry carry Polish templates and rules?

Date: 2026-12-10. Ticket: #5.

## Answer

Yes, for the files. Not enough, for the agent.

- Rules (markdown) fit `registry:file` with a `target`. Templates fit `registry:block`: the page code plus a markdown guide, with rules pulled in through `registryDependencies`.
- `npx shadcn add` installs both. A local gallery can read the built `public/r/*.json` directly, so one source feeds both.
- shadcn's own MCP can find and list these items, but it hides their metadata and only shows file contents through one odd tool. The Polish MCP must still serve the rules and templates itself.

## Item types that fit

Types come from the schema (https://ui.shadcn.com/schema/registry-item.json) and the docs (https://ui.shadcn.com/docs/registry/registry-item-json). There is no markdown, rules or skill type. The full list is: base, block, component, font, hook, item, lib, page, file, style, theme, ui.

| Polish thing | Type | Why |
| --- | --- | --- |
| A rule (markdown) | `registry:file` | Docs: "Use for miscellaneous files." `target` is required. The docs' own example installs a rules file: `"target": "~/.cursor/rules/custom-python.mdc"` (https://ui.shadcn.com/docs/registry/examples). |
| A template | `registry:block` | Docs: "complex components with multiple files". Holds the page TSX and a markdown guide. |
| Template route file | `registry:page` or `registry:file` | See the warning below. |
| Anything else | `registry:item` | "Universal items". Behaves like `registry:file` on install. |

Also useful, from the schema:

- `registryDependencies` pulls other items in first. A template can depend on `@extend-shopify/combobox` and on its rules.
- `categories` (string list) and `meta` (any key/value object) hold things like kind, approval and topic.
- `docs` is a markdown string the CLI prints after install.

## What I ran

Scratch registry, shadcn CLI 4.24.1, served over a local HTTP server and installed into scratch projects.

- `shadcn build` accepts markdown files as `registry:file`. It keeps `meta`, `categories` and `docs` in the built JSON. The repo pins shadcn 3.0.0; I also built with 3.0.0 and got the same result for `meta`, `categories` and file types.
- `shadcn add @ns/list-page` wrote a markdown file to `.polish/templates/list-page.md`, and pulled in its rules dependency to `.polish/rules/copy.md`. The `docs` text printed after install.
- `shadcn view`, `shadcn search -t registry:file` and `-t registry:block` all work on these items. The CLI `view` shows full file content, `meta` and `docs`.
- The item list comes from `{namespace}/registry.json`. The repo already builds that file.

## Warning: `registry:page` can silently do nothing

A `registry:page` file is only written for Next.js (app or pages router), React Router and Laravel projects. In any other project the CLI skips it with no error and no message. I saw this: in a plain project, `add` reported success and wrote nothing. After I added a `next.config.js` it wrote the file.

Source: `resolveFilePath` and its page mapper in `@shadcn/registry` 0.3.1, the library inside shadcn 4.24.1.

Unverified: whether a Shopify app template is detected as React Router. Check on a real app before relying on `registry:page`.

Safer choice: ship the template TSX as `registry:file` with an explicit `target`. Trade-off, read from the CLI source and not run: `registry:file` content is written as-is, so import aliases like `@/components/ui/...` are not rewritten to the project's aliases. `registry:block` and `registry:page` files are rewritten.

## How shadcn's MCP exposes these

Run with `npx shadcn@latest mcp`. It reads `registries` from the project's `components.json` (https://ui.shadcn.com/docs/mcp). I called it over stdio. It has tools only (no resources or prompts), seven in all:

`get_project_registries`, `list_items_in_registries`, `search_items_in_registries`, `view_items_in_registries`, `get_item_examples_from_registries`, `get_add_command_for_items`, `get_audit_checklist`.

What an agent sees for our test items:

- List and search return name, type and description. Search is fuzzy on name and description, with a `types` filter. A search for `rules` found the rules item.
- `view_items_in_registries` returns name, description, type, and only a file count. It does not return file content, `meta`, `categories` or `docs`. Its description says it includes "files content"; it does not (checked by running it and by reading the formatter).
- The only way to read file content is `get_item_examples_from_registries`. It matches by query and prints every file inside a ```tsx fence, even markdown.
- Install is not done by the MCP. `get_add_command_for_items` returns the CLI command.
- It needs a `components.json` in the working directory.

## What the Polish MCP must still serve

The shadcn MCP is a package finder. Polish needs more:

- Rules by topic and by page type, with `meta`/`categories` filtering. shadcn's MCP drops those fields.
- Real markdown output, not code fences, and one call that returns a template with its rules.
- Approval state: show only approved templates and rules.
- The self-check list for copy, and the "Shopify `s-*` first, then registry, then Tailwind" order.
- Any lookup that does not need a `components.json` in the agent's folder.

The Polish MCP can read the same built JSON (or `registry.json`) as its data, so there is still one source.

## Not verified

- Shopify app template detection for `registry:page` (above).
- Import rewriting differences for `registry:file` versus `registry:block` (read from source only).
- Any size limit on registry items. None found in the docs.
- Whether future shadcn versions add a rules or skill type. Today's docs list none.
