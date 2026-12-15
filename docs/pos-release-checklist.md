# POS release checklist

Run this when Shopify ships a new API version. Shopify ships one about every quarter, and the next candidate is 2027-01 (the npm package already has a release candidate under the `rc` tag).

The POS previewer draws Shopify's 40 POS tags itself, because Shopify ships no browser runtime for them. Nothing tells the previewer when Shopify changes a component. This checklist is how a change gets noticed. It takes about two hours, plus the device check.

You need:

- The repo cloned and `pnpm install` run. See the [setup guide](polish-setup.md).
- A network connection. Steps 1, 3 and 6 call npm, GitHub and Shopify.
- For steps 6 and 7: a Shopify app you can sign in to, a dev store with the POS app signed in on an iPad or iPhone, and the [Shopify CLI](https://shopify.dev/docs/api/shopify-cli) (`shopify version` prints a version).

Work on a branch and open a pull request. A maintainer approves it, as for every POS change.

## 1. Bump the package and run the drift tests

Find the version for the new API version. Shopify publishes one npm tag per API version, such as `2026-10`, and `latest` and `rc` for the newest.

```bash
npm view @shopify/ui-extensions dist-tags --json
```

Install it with the exact version, with no `^`. The drift tests compare the previewer with this package, so the version has to be pinned.

```bash
pnpm add -D --save-exact @shopify/ui-extensions@2027.1.0
```

Replace `2027.1.0` with the version from the tag. Then run the drift tests. They check the tag list, every prop and the values a union-typed prop allows, the extension targets and the icon names.

```bash
pnpm exec vitest run --project unit app/gallery/_pos/drift
```

Then run all the unit tests.

```bash
pnpm test:unit
```

Each failure names what changed:

- A tag added or removed: add or delete the element in `app/gallery/_pos/elements/` and in `define-pos-elements.ts`, and add its comparison to `app/gallery/pos-look/layout-samples.ts` or `form-samples.ts`. The calibration test fails until every tag has one.
- A prop or value the previewer lacks: update the element's `spec`. A value the previewer cannot draw goes in `app/gallery/_pos/elements/not-drawn.ts` with the reason.
- A new target: read its page in Shopify's docs, then add it to `app/gallery/_pos/known-package-surface.ts` and `lib/polish/check-pos/pos-targets.ts`.
- A new icon: draw it in `icon-drawings.ts`, or add it to `known-package-surface.ts` and let it show the generic glyph, which the calibration page marks.

Done when `pnpm test:unit` passes with the new version.

## 2. Read the changelog

Read what Shopify says changed for POS UI extensions. Look for renamed or removed components, new targets, new required properties and a changed minimum POS version.

- [Shopify developer changelog](https://shopify.dev/changelog): filter it for POS.
- [POS UI extensions reference, latest version](https://shopify.dev/docs/api/pos-ui-extensions/latest)
- [Releases of Shopify/ui-extensions](https://github.com/Shopify/ui-extensions/releases)

Write down anything that touches a template. Step 5 and the device check come back to it.

## 3. Check Shopify's screenshots

The look values came from Shopify's own screenshots. The screenshot manifest (`app/gallery/_pos/look/screenshots-manifest.json`) lists every screenshot a measured value came from, with its git SHA. This script asks GitHub what the screenshots folder holds now, and prints which manifest screenshots changed or were removed and which screenshots are new since the pinned commit.

```bash
node scripts/check-pos-look.mjs
```

GitHub allows 60 calls an hour without a token, and one run makes 3. To raise the limit, set `GITHUB_TOKEN` (or `GH_TOKEN`) first. The script sends it to GitHub only and never prints it.

The exit code tells you what happened:

| Exit code | Meaning |
| --- | --- |
| 0 | It looked, and nothing changed. |
| 1 | It looked, and a screenshot changed, was removed or was added, or the manifest does not match its own pinned commit. |
| 2 | It could not look: no network, a timeout, GitHub's rate limit, an HTTP error or a truncated answer. The message says which. Fix that and run it again. Never read 2 as "no changes". |

If the new API version lives on another branch, change `branch` in the manifest to that branch first. If GitHub answers 404, Shopify moved the screenshots folder: find the new folder in the [repo](https://github.com/Shopify/ui-extensions) and update every `path` in the manifest.

For a changed or removed screenshot, open the image on the [calibration page](#4-rebuild-and-compare-the-previews) and measure it again against the old value. Update the tokens in `app/gallery/_pos/look/pos-look-tokens.ts`. A token read from an image names that image as its `source`. A test fails if the manifest lacks an image a token names, and if it lists one no token uses, so the manifest and the tokens change together.

Then pin the new commit. Print the SHAs of the screenshots folder at the commit you want, with the branch name or a full commit SHA in place of `2026-10`:

```bash
gh api "repos/Shopify/ui-extensions/git/trees/2026-10:packages/ui-extensions/docs/surfaces/point-of-sale/screenshots" --jq '.tree[] | "\(.sha) \(.path)"'
```

Copy the SHA of each file in the manifest. Set `commit` to the full commit SHA that `node scripts/check-pos-look.mjs` printed after "Branch now" (it prints 12 characters, and `gh api repos/Shopify/ui-extensions/commits/2026-10 --jq .sha` prints all 40). Run the script again. It must exit 0, and "Manifest problems" must not appear.

## 4. Rebuild and compare the previews

`pnpm dev` builds the registry and the five template previews first, then starts the site.

```bash
pnpm dev
```

When it says `Ready`, open these pages. They need the new pinned commit from step 3, because the calibration page loads Shopify's screenshots from it.

- `http://localhost:3000/gallery/pos-look`: the calibration page. It is not linked from the site. Read the list of guessed tokens, then go through all 40 tags. Next to each, Shopify's screenshot should look like the stand-in. Where it does not, read the note, then decide whether the look changed or Shopify zoomed the image.
- The templates, each on iPad and iPhone and in every state: `/gallery/pos-smart-grid-tile`, `/gallery/pos-action-menu-item`, `/gallery/pos-detail-block`, `/gallery/pos-form-modal`, `/gallery/pos-list-select`, `/gallery/pos-cart-line-action`, `/gallery/pos-order-items-action`.

Done when you have looked at every template and the 40 comparisons, and every difference is either fixed or written in the pull request.

## 5. Update the API version

The version is written in several places. List them:

```bash
grep -rn "2026-10" lib app scripts --include='*.ts' --include='*.tsx' --include='*.mjs'
```

Replace `2026-10` with the new version where it names the API version the templates target:

- `apiVersion`, `configSnippet` (`api_version = "..."`) and the description text in each `lib/polish/templates/pos-*-template.ts`, and the `apiVersion` type in `lib/polish/templates/catalogue.ts`.
- `POS_API_VERSION` in `lib/polish/start-here.ts`, which the POS `start_here` text uses.
- `API_VERSION` in `app/gallery/_pos/apis/stand-in-settings.ts`.
- The messages in `lib/polish/check-pos/check-old-react-style.ts`.
- The description of each POS item in `registry.json`.
- The comments in `app/gallery/_pos/elements/element-spec.ts`, `form-specs.ts` and `lib/polish/check-pos/pos-targets.ts` that say which types the code was written from. Change them after step 1 has shown the code matches the new types.

Leave `app/gallery/_templates/list-page-sample-data.ts` alone: its hits are dates (`2026-10-30`), not versions.

Rebuild the registry files, then run everything:

```bash
pnpm registry:build
pnpm test
```

`CALIBRATION` in `pos-look-tokens.ts` records the last check against a device. Change it only when step 7 compares the previewer with a device: set `device` to that device and `date` to the day of the check. A version bump with no device check leaves it alone, and the frames keep saying `Calibrated against a device: no`.

## 6. Scaffold a fresh extension and compare

Shopify's CLI writes the files the templates sit next to: `shopify.extension.toml`, `package.json` and `tsconfig.json`. If the CLI changed them, the templates' config snippets and notes are out of date.

In a throwaway app that you can sign in to, run these three. They are Shopify's Preact scaffolds for the targets the templates use.

```bash
shopify app generate extension --template pos_smart_grid --flavor preact --name scratch-tile
shopify app generate extension --template pos_action --flavor preact --name scratch-action
shopify app generate extension --template pos_block --flavor preact --name scratch-block
```

Compare each with the template that has the same kind of target. The template folders are in `registry/extend-shopify/pos/`:

```bash
diff -ru extensions/scratch-tile/src registry/extend-shopify/pos/pos-smart-grid-tile/src
diff -u extensions/scratch-tile/tsconfig.json registry/extend-shopify/pos/pos-smart-grid-tile/tsconfig.json
```

Read the scaffold's `shopify.extension.toml` next to the `configSnippet` of each template in `lib/polish/templates/`. The diff is expected to be large, since the templates do more than the scaffolds. What you look for is the scaffold's structure: new imports, a new entry shape, new keys in the TOML, a new `tsconfig.json` setting. Delete the throwaway extensions afterwards.

## 7. Check on a device

The gallery preview is approximate, and a device check is the final word. Run each template once, on both an iPad and an iPhone if you have both.

```bash
shopify app dev
```

Open the Dev Console that the command prints, and scan its QR code with a phone or tablet that has the POS app signed in to the dev store. Put each of the five templates on its screen: the smart grid tile and modal on the home screen, the menu item and modal and the block on a customer details screen, the form modal and the list from the home screen.

For each, compare the real screen with the previewer's state of the same name. Note every difference with a screenshot, and put them in the pull request. Do not commit the screenshots unless a maintainer says so: they show Shopify's app. Commit only the measured numbers, as tokens with the basis `device`.

Done when all five run on the device with no error screen, and the differences are listed.

## When you are done

The pull request holds the new `@shopify/ui-extensions` version, the manifest and tokens from step 3, the version bump from step 5, the output of `node scripts/check-pos-look.mjs`, and the list of differences from steps 4 and 7. It also says which steps you could not run.
