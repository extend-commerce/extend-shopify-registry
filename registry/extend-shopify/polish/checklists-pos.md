# POS checklists

Two short yes or no lists for what a script cannot judge in a POS extension. Yes means pass. Answer both before handing work back, and fix every no, or write the reason in the pull request.

## Copy checklist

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

## Design checklist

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
