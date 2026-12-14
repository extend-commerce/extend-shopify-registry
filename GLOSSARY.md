# Polish

Polish gives coding agents and engineers the means to build Shopify admin app pages that look and read like the admin. It sits next to the extend-shopify registry in this repo.

## Language

**Template**:
A whole admin app page or extension, such as a list page or a checkout block, written from Shopify's own pattern for that page or target.
_Avoid_: Page, layout, boilerplate

**Rule**:
One requirement for how an admin page looks or reads, with an ID, a topic, a check type, a reason and a source link. It is either a **Copy rule** or a **Design rule**.
_Avoid_: Guideline, standard

**Copy rule**:
A **Rule** about the words in the interface, such as casing, tone, punctuation and wording of buttons and errors.
_Avoid_: Content rule, writing rule, text rule

**Design rule**:
A **Rule** about how the interface looks and moves, such as motion, easing, colour and layout.
_Avoid_: Style rule, visual rule, UI rule

**Banned word list**:
The words and phrases that must never appear in interface copy, each with a suggested replacement. It is shared by every app and grows by pull request.
_Avoid_: Blocklist, blacklist, forbidden words

**App word list**:
An app's own list of preferred terms, each with the synonyms it replaces, so one concept keeps one name across the app. It lives in the app repo, never in Polish.
_Avoid_: Glossary, dictionary, term base

**Copy check**:
A deterministic check of an app's interface strings against the **Copy rule**s, the **Banned word list** and the **App word list**. It names each rule a string breaks and how to fix it.
_Avoid_: Copy lint, copy review, text check

**Copy checklist**:
The 12 yes or no questions about copy that a person or agent answers before handing work back, for what a **Copy check** cannot judge.
_Avoid_: Copy review, copy QA

**Design check**:
A deterministic check of an app's code against the **Design rule**s. It names each rule the code breaks, where, and how to fix it.
_Avoid_: Design lint, style check, CSS check

**Design checklist**:
The 10 yes or no questions about design that a person or agent answers before handing work back, for what a **Design check** cannot judge.
_Avoid_: Design review, design QA

**Registry component**:
A component from the extend-shopify registry that fills a gap where Shopify has no component of its own. It is built on Shopify's design tokens.
_Avoid_: Custom component, shared component, widget

**Component order**:
The order in which to reach for a building block: a Shopify component first, then a **Registry component**, then Tailwind on Shopify's tokens for layout and small custom pieces.
_Avoid_: Component priority, component hierarchy

**Surface**:
Where the work runs in Shopify: the admin, POS, checkout or customer accounts. Polish's tools take a surface (`admin`, `pos`, `checkout` or `customer-account`) and answer for that one.
_Avoid_: Platform, channel, product

**Target**:
The named spot in a surface where an extension appears, such as `pos.home.tile.render` on POS, `purchase.checkout.block.render` in checkout, or `customer-account.order-status.block.render` in customer accounts. The target decides which components the extension may use.
_Avoid_: Slot, extension point, placement

**POS template**:
A whole POS extension, such as a tile with its modal, written from Shopify's own pattern for that target. It is a **Template** for the POS surface.
_Avoid_: POS page, POS boilerplate

**POS look tokens**:
The named values that set how the POS previewer looks: colors, sizes, type and spacing. Each records its basis (measured from a Shopify screenshot, taken from the device, or guessed) and where it came from.
_Avoid_: POS theme, POS styles, POS variables

**Approximate preview**:
The picture of a POS template in the gallery. It is drawn by Polish and not by Shopify's POS app, so it can differ from a device, and a device check is the final word.
_Avoid_: POS simulator, POS emulator, pixel-perfect preview

**Stand-in**:
Polish's own drawing of one Shopify POS component, used by the **Approximate preview** because Shopify ships no browser version of it.
_Avoid_: Mock, fake, polyfill, shim
