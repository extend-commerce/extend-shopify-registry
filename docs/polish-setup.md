# Set up Polish in an app repo

Polish helps coding agents build Shopify admin pages and extensions for POS, checkout, and customer accounts that look and read like Shopify's own. This guide gets one app repo ready to use it. It takes about ten minutes.

You will do six things:

1. Run Polish on your machine.
2. Connect three MCP servers to your agent.
3. Add one line to the agent's instructions.
4. Install eight design skills.
5. Write the app word list.
6. Learn what changes when you build for POS.

The terms used here are in the [glossary](../GLOSSARY.md).

## 1. Run Polish locally

Polish is a Next.js app in this repo. It serves the MCP endpoint your agent calls.

```bash
git clone https://github.com/extend-commerce/extend-shopify-registry
cd extend-shopify-registry
pnpm install
pnpm dev
```

When it says `Ready`, the MCP endpoint is `http://localhost:3000/mcp`. A plain browser visit to that URL answers `405`. That is normal. Only an MCP client can talk to it.

Keep `pnpm dev` running while you work. If your app also uses port 3000, start Polish on another port and use that port in every URL below:

```bash
pnpm dev --port 3100
```

The endpoint only answers requests for `localhost`, `127.0.0.1` and `[::1]` on its own port. That stops a web page on another site from calling it through your browser. A request body over 1 MB is refused.

On a Vercel deployment Polish also answers its own addresses with no setup. It reads the `VERCEL_URL`, `VERCEL_BRANCH_URL` and `VERCEL_PROJECT_PRODUCTION_URL` variables that Vercel sets on every deployment, and accepts those host names and their `https` origins. Any other host is still refused.

To serve Polish from another host name, set these before you start it:

| Variable | Meaning |
| --- | --- |
| `POLISH_MCP_ALLOWED_HOSTS` | Comma-separated `Host` header values to accept instead of the local ones, such as `polish.example.com`. Include the port when the address has one. The Vercel host names stay allowed. |
| `POLISH_MCP_ALLOWED_ORIGINS` | Comma-separated `Origin` values to accept. Default: `http` and `https` versions of the allowed hosts. The `https` origins of the Vercel host names stay allowed. A request with no `Origin` header, which is how agents call, always passes. |
| `POLISH_MCP_TRUSTED_PROXY` | Set to `true` only when a proxy you control sits in front and sets `X-Forwarded-Host` and `X-Forwarded-Proto`. Without it Polish ignores those headers when it builds template links. |

## 2. Connect the three MCPs

Your agent uses three MCP servers. Each has its own job.

| MCP | Job |
| --- | --- |
| Polish | Templates, rules, checks and taste. |
| Shopify Dev MCP | Checks your code against Shopify's components and APIs. |
| shadcn MCP | Installs registry components from the extend-shopify registry. |

Run these in your app repo.

### Polish

For Claude Code:

```bash
claude mcp add --transport http polish http://localhost:3000/mcp
```

This saves the server for you only, in this project. To share it with the team, add `--scope project`. That writes a `.mcp.json` file in the repo. Claude Code asks each person to approve a project server the first time.

For any other agent that reads a `.mcp.json` file:

```json
{
  "mcpServers": {
    "polish": {
      "type": "http",
      "url": "http://localhost:3000/mcp"
    }
  }
}
```

### Shopify Dev MCP

Shopify's own page for this is [Dev MCP server](https://shopify.dev/docs/apps/build/devmcp). It runs locally and needs no sign-in.

For Claude Code:

```bash
claude mcp add --transport stdio shopify-dev-mcp -- npx -y @shopify/dev-mcp@latest
```

For any other agent, add this to its MCP config:

```json
{
  "mcpServers": {
    "shopify-dev-mcp": {
      "command": "npx",
      "args": ["-y", "@shopify/dev-mcp@latest"]
    }
  }
}
```

### shadcn MCP with the extend-shopify registry

Two steps. Run both in the app repo. It needs [shadcn initialized](https://ui.shadcn.com/docs/installation), so a `components.json` file must exist.

First, add the shadcn MCP. This writes `.mcp.json` and adds `shadcn` as a dev dependency:

```bash
npx shadcn@latest mcp init --client claude
```

Second, register our registry so the MCP can find our components:

```bash
npx shadcn@latest registry add @extend-shopify=https://extend-shopify-registry.vercel.app/r/{name}.json
```

That adds this to `components.json`:

```json
{
  "registries": {
    "@extend-shopify": "https://extend-shopify-registry.vercel.app/r/{name}.json"
  }
}
```

### All three in one file

If you share one `.mcp.json` with the team, this is the whole file:

```json
{
  "mcpServers": {
    "polish": {
      "type": "http",
      "url": "http://localhost:3000/mcp"
    },
    "shopify-dev-mcp": {
      "command": "npx",
      "args": ["-y", "@shopify/dev-mcp@latest"]
    },
    "shadcn": {
      "command": "npx",
      "args": ["shadcn@latest", "mcp"]
    }
  }
}
```

### Check it works

Restart your agent. In Claude Code, run `/mcp`, or run this in the terminal:

```bash
claude mcp list
```

Each server should say `Connected`. A project server that says `Pending approval` needs you to open `claude` once and approve it. The Polish server says `Failed` when `pnpm dev` is not running.

## 3. Tell your agent to use Polish

Add this line to the app repo's `CLAUDE.md` or `AGENTS.md`:

```md
For any Shopify UI or copy, call Polish's `start_here` first and pass surface "admin", "pos", "checkout", or "customer-account" for the app you are building for.
```

One line works for every surface. `start_here` returns the workflow, the component order and which MCP does what for that surface. The agent takes it from there. An agent that leaves `surface` out gets the admin answer, with a line at the end that says so and names POS, checkout, and customer accounts.

## 4. Install the eight design skills

Polish recommends eight skills from Emil Kowalski. He writes about design engineering, the small details that make software feel right. The skills are his work, [published here](https://github.com/emilkowalski/skills) under the MIT license. Thank you, Emil.

| Skill | What it does |
| --- | --- |
| `emil-design-eng` | His design-engineering philosophy for polish, component design and animation decisions. |
| `break-ui` | Feeds a UI worst-case data, such as long names and missing fields, and reports what breaks. |
| `fix-layout-shift` | Finds content that jumps when fonts, images or data arrive. |
| `prototype` | Builds several different versions of a UI piece behind a picker, so you can choose. |
| `apple-design` | Apple's approach to interface design and fluid motion, for the web. |
| `interrupt-ui` | Makes every animation interruptible. |
| `learn-taste` | Turns your design corrections into written rules. |
| `pick-ui-library` | Picks a library for a frontend task from a curated list. |

Run this in the app repo:

```bash
npx skills@latest add emilkowalski/skills --skill emil-design-eng break-ui fix-layout-shift prototype apple-design interrupt-ui learn-taste pick-ui-library --agent claude-code --yes
```

This puts the skills in the repo, not in your home folder. For Claude Code that is `.claude/skills/`. It also writes `skills-lock.json`. Commit both so the team gets the same skills.

For another agent, change the `--agent` value. Run `npx skills@latest add --help` to see the options. Drop `--yes` if you want to confirm each step.

`pick-ui-library` may point at a component from outside Shopify. Do not use it in an app straight away. It is rebuilt in the registry on Shopify's tokens and approved first. That is part of the component order.

## 5. Write the app word list

The app word list keeps one name for one concept across your app. If your app says "Discount code", the check flags "promo code" and "coupon".

Create `polish-words.json` at the root of the app repo. It lives in the app repo and never in Polish.

```json polish-words.json
{
  "terms": [
    {
      "preferred": "Discount code",
      "synonyms": ["promo code", "coupon"]
    },
    {
      "preferred": "Loyalty tier",
      "synonyms": ["loyalty level", "membership rank"]
    }
  ],
  "properNouns": ["Acme Rewards"]
}
```

- `terms` has one entry per concept. `preferred` is the term your app uses. `synonyms` are the words it does not use. Each entry needs at least one synonym.
- `properNouns` is optional. List your app's own name and product names. The check keeps their capital letters.
- Matching ignores capital letters and also catches plurals.

Polish never reads this file by itself. The agent sends its contents to `check_copy` as `appWordList`. Add a second line to `CLAUDE.md` or `AGENTS.md` so it does:

```md
When you call Polish's `check_copy`, pass the contents of `polish-words.json` as `appWordList`.
```

Keep to the format in the example. Polish rejects an entry with no `preferred` or no `synonyms`.

## 6. Build for POS

A POS extension is Preact code with `s-*` components that runs inside Shopify's POS app. Polish has five POS templates, rules for POS and POS checks. An agent reaches all of them by passing surface "pos", which the instruction line you added already tells it to do. Polish's gallery shows each template on a drawn iPad and iPhone. That preview is approximate: Shopify offers no browser preview for POS, so check on a device before you release.

### The Shopify Dev MCP steps

POS adds two calls to the Shopify Dev MCP from step 2. The agent makes them. Polish does not.

1. Call `learn_shopify_api` with `api: "pos-ui"` and `version: "2026-10"`. It returns a `conversationId` that the other Dev MCP tools need.
2. Call `validate` for every file: the `conversationId` from step 1, `api: "pos-ui"`, `version: "2026-10"`, the file's exact `extensionTarget`, and the code as `code: [{ content, language: "tsx" }]`. Fix the file and validate again until it is clean.
3. Run Polish's `check_copy` on every string and `check_design` on every file, with surface "pos" and the file's target.

`validate` comes before the checks because a component with a bad property replaces the whole extension with an error screen on the device, and only `validate` catches an invented component or property.

### The Dev MCP sends data to Shopify

Published builds of Shopify's Dev MCP send tool inputs and results to Shopify. Its README documents an opt-out: create an empty `~/.config/shopify-ai-toolkit/opt-out` file, or set `OPT_OUT_INSTRUMENTATION=true` or `DO_NOT_TRACK=1` where the server starts.

To create the file, run this once on each machine:

```bash
mkdir -p ~/.config/shopify-ai-toolkit && touch ~/.config/shopify-ai-toolkit/opt-out
```

To set the variable instead, add an `env` entry to the server in your MCP config:

```json
{
  "mcpServers": {
    "shopify-dev-mcp": {
      "command": "npx",
      "args": ["-y", "@shopify/dev-mcp@latest"],
      "env": { "OPT_OUT_INSTRUMENTATION": "true" }
    }
  }
}
```

Check what the team wants before you opt out or stay in. Polish does not decide this for you.

## 7. Build for checkout

A checkout UI extension is Preact code with `s-*` components that runs inside Shopify's checkout. Polish has rules and checks for it. An agent reaches them by passing surface "checkout". Before it draws a control it reads `shopify.instructions`, and it reads the result of every cart change, because a failure comes back as `{ type: "error" }` and does not throw. Check it in a dev store, including the checkout editor. There is no gallery preview for checkout yet.

### The Shopify Dev MCP steps

1. Call `learn_shopify_api` with `api: "polaris-checkout-extensions"` and `version: "2026-10"`. It returns a `conversationId` that the other Dev MCP tools need.
2. Call `validate` for every file: the `conversationId` from step 1, `api: "polaris-checkout-extensions"`, `version: "2026-10"`, the file's exact `extensionTarget`, and the code as `code: [{ content, language: "tsx" }]`. Fix the file and validate again until it is clean.
3. Run Polish's `check_copy` on every string and `check_design` on every file, with surface "checkout" and the file's target.

`validate` comes before the checks. Polish's checks cover its lint rules. `validate` is what knows each target's components.

## 8. Build for customer accounts

A customer account UI extension is Preact code with `s-*` components that runs on the order index, the order status page, the profile and full pages. Polish has rules and checks for it. An agent reaches them by passing surface "customer-account". It reads `shopify.instructions` before it offers a control, and on an order-status block it renders nothing when it has nothing to show. Check it with the customer account preview in a dev store. There is no gallery preview for customer accounts yet.

### The Shopify Dev MCP steps

1. Call `learn_shopify_api` with `api: "polaris-customer-account-extensions"` and `version: "2026-10"`. It returns a `conversationId` that the other Dev MCP tools need.
2. Call `validate` for every file: the `conversationId` from step 1, `api: "polaris-customer-account-extensions"`, `version: "2026-10"`, the file's exact `extensionTarget`, and the code as `code: [{ content, language: "tsx" }]`. Fix the file and validate again until it is clean.
3. Run Polish's `check_copy` on every string and `check_design` on every file, with surface "customer-account" and the file's target.

The note above about the Dev MCP sending data to Shopify applies here too.

## What happens next

When an agent builds a page or an extension, it follows the workflow from `start_here`. It picks a template, builds, runs `check_copy` and `check_design`, answers both checklists, then fixes every flag or writes the reason in the pull request. A flag is never an optional warning.
