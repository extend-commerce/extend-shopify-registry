# POS components rules

Rules for the POS components: buttons, lists, forms, feedback and the rest.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## POS-ACT-01

- Check: lint
- Surfaces: pos
- Rule: Name the action on a button, for example "Save customer" or "Process payment". Never use "OK" or "Submit" alone.
- Reason: Shopify's POS button page says so. Read the source for the original wording.
- Source: [Button](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/actions/button)
