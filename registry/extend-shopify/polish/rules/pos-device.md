# POS device rules

Rules for POS devices: touch targets, screen sizes, performance and offline use.

Check types: `lint` means a script can catch it, `review` needs a person or an agent to look, `measure` has a number to test.

## POS-TCH-01

- Check: measure
- Surfaces: pos
- Rule: Make every interactive element at least 44 by 44 pixels.
- Reason: Shopify's POS performance page says so. Read the source for the original wording. It gives the only touch numbers Shopify sets for POS.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-TCH-02

- Check: measure
- Surfaces: pos
- Rule: Leave at least 8 pixels between touch targets.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-TCH-03

- Check: review
- Surfaces: pos
- Rule: Use s-button for critical actions, so the platform sizes them for touch.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-TCH-04

- Check: review
- Surfaces: pos
- Rule: Design for tablet and phone from the start. Size things relatively, not in fixed pixels, and look at the layout on a small and a large screen.
- Reason: Shopify's POS performance and Device API pages say so. Read the sources for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale), [Device API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/device-api)

## POS-TCH-05

- Check: review
- Surfaces: pos
- Rule: Where the layout must differ between a tablet and a phone, branch on isTablet from the Device API.
- Reason: Shopify's Device API page says so. Read the source for the original wording.
- Source: [Device API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/device-api)

## POS-TCH-07

- Check: lint
- Surfaces: pos
- Rule: Do not give an s-stack a percentage size inside a scrollable container, such as s-scroll-box. On a phone it does not behave as expected there.
- Reason: Shopify's Stack page says so. Read the source for the original wording.
- Source: [Stack](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/layout-and-structure/stack)

## POS-PRF-01

- Check: measure
- Surfaces: pos
- Rule: Respond to every operation in under 2 seconds, complex ones included, with realistic data.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-PRF-02

- Check: review
- Surfaces: pos
- Rule: Test on tablets (iOS and Android, several sizes), on phones (high end and entry level) and on older hardware.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-PRF-03

- Check: review
- Surfaces: pos
- Rule: Test with a realistic catalogue, many orders, and products with many variants and options.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-PRF-04

- Check: review
- Surfaces: pos
- Rule: Test next to other POS extensions.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-PRF-05

- Check: measure
- Surfaces: pos
- Rule: Watch memory. In Chrome DevTools, a pause means the extension is near its memory limit.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-PRF-06

- Check: review
- Surfaces: pos
- Rule: Load what is not on screen lazily, release resources, and keep intervals, subscriptions and effects few.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-PRF-07

- Check: review
- Surfaces: pos
- Rule: Batch cart work with bulkCartUpdate, bulkSetLineItemDiscounts and bulkAddLineItemProperties. Never chain dependent requests.
- Reason: Shopify's POS performance and Cart API pages say so. Read the sources for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale), [Cart API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/contextual-apis/cart-api)

## POS-PRF-08

- Check: review
- Surfaces: pos
- Rule: Cache data. Use stale-while-revalidate for data that changes slowly, and debounce or throttle noisy subscriptions.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-PRF-09

- Check: review
- Surfaces: pos
- Rule: Cancel async work when the component unmounts. Do not track one async job with several state variables.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-PRF-10

- Check: review
- Surfaces: pos
- Rule: Defer start-up work that is not essential, load progressively and keep dependencies small.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-PRF-11

- Check: review
- Surfaces: pos
- Rule: Keep core features working on entry-level hardware, even if the extras are simpler there.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-PRF-12

- Check: review
- Surfaces: pos
- Rule: Clear cached data once nothing needs it.
- Reason: Shopify's POS performance page says so. Read the source for the original wording.
- Source: [POS performance](https://shopify.dev/docs/apps/build/performance/point-of-sale)

## POS-OFF-01

- Check: review
- Surfaces: pos
- Rule: Set runs_offline = true for workflows staff need during an outage. Direct API access and app authentication do not work offline.
- Reason: Shopify's POS UI extensions reference says so. Read the source for the original wording.
- Source: [POS UI extensions reference](https://shopify.dev/docs/api/pos-ui-extensions/latest)

## POS-OFF-02

- Check: review
- Surfaces: pos
- Rule: Offline mode works only on the targets and APIs Shopify lists. The APIs are Storage, Locale, Toast, Connectivity, Device, Scanner, Navigation, Action, PinPad, Cash Drawer and Camera. The customer details and draft order details targets do not run offline.
- Reason: Shopify's POS UI extensions reference says so. Read the source for the original wording. A script cannot tell which targets an extension needs offline, so a person or an agent checks.
- Source: [POS UI extensions reference](https://shopify.dev/docs/api/pos-ui-extensions/latest)

## POS-OFF-03

- Check: review
- Surfaces: pos
- Rule: Read the Connectivity API. When the network is down, say which features are unavailable and what staff can do next.
- Reason: Shopify's Connectivity API and POS UI extensions reference pages say so. Read the sources for the original wording.
- Source: [Connectivity API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/connectivity-api), [POS UI extensions reference](https://shopify.dev/docs/api/pos-ui-extensions/latest)

## POS-OFF-04

- Check: review
- Surfaces: pos
- Rule: Queue work that is not critical and sync it later, or say plainly that the feature needs a network.
- Reason: Shopify's Connectivity API and Register details pages say so. Read the sources for the original wording.
- Source: [Connectivity API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/connectivity-api), [Register details targets](https://shopify.dev/docs/api/pos-ui-extensions/latest/targets/register-details)

## POS-OFF-05

- Check: review
- Surfaces: pos
- Rule: Plan for the network on s-embed and any remote content. They do not load offline.
- Reason: Shopify's Embed page says so. Read the source for the original wording.
- Source: [Embed](https://shopify.dev/docs/api/pos-ui-extensions/latest/web-components/media-and-visuals/embed)

## POS-OFF-06

- Check: review
- Surfaces: pos
- Rule: Treat connectivity status as "the internet is reachable" and nothing more. It says nothing about speed.
- Reason: Shopify's Connectivity API page says so. Read the source for the original wording.
- Source: [Connectivity API](https://shopify.dev/docs/api/pos-ui-extensions/latest/target-apis/platform-apis/connectivity-api)

## POS-OFF-07

- Check: review
- Surfaces: pos
- Rule: Offline mode needs POS 11.0 and Shopify CLI 3.92.0 or later.
- Reason: Shopify's POS UI extensions reference says so. Read the source for the original wording. A script cannot read which POS version a shop runs, so a person or an agent checks.
- Source: [POS UI extensions reference](https://shopify.dev/docs/api/pos-ui-extensions/latest)
