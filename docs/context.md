# Context – Selco eCommerce front-end replatform

> **Confidential.** This is our own summary of the RFP pack. The source
> documents are **not** in this repo and must never be copied into it. This repo
> must stay private (see [ADR 0012](decisions/0012-confidentiality-and-hosting.md)).

## Source documents (read-only, outside this repo)

All in `/Users/dmytro.ivanov/Projects/selco-internal/RFP/`:

| #   | File                                                                           | What it is                                                          |
| --- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| 1   | `1 - RFP Front-End Replatform - Selco.pdf`                                     | Scope, design commission, delivery, commercial and evaluation       |
| 2   | `2 - BRD eCommerce Front-End Replatform - Selco - RFP Issue.pdf`               | 21 business requirements (BR-01–BR-21), BC-01/BC-02                 |
| 3   | `3 - PRD  eCommerce Front-End Replatform - Selco - RFP Issue.pdf`              | Product requirements across 12 epics, with acceptance criteria      |
| 4   | `4 - Parity Document - eCommerce Front-End Replatform - Selco - RFP Issue.pdf` | Functions that carry over (PS-* refs), excluded defects, removals   |
| 5   | `5 - RFP Intergrations - Front-end eCommerce - Selco.pdf`                      | Separate integration procurement                                    |
| 6   | `6 - Intergration Requirements - Selco - RFP Issue.pdf`                        | Today's integrations (E01–E29), new needs (N01–N14), open questions |

## Summary (as read on 03/11/2026)

**Programme.** Selco Builders Warehouse (part of Grafton Group) is replacing its
Adobe PWA Studio storefront with a new front end on Adobe Commerce (a new
instance if required), with a full customer-experience redesign. RFP ref
SELCO-ECOM-RFP-2026, managed by The Journey Consultancy. Responses due
06/11/2026; presentations likely w/c 09/11/2026; decision December 2026; start 2027. No front-end code carries over. The PRD records a business _preference
for Hyvä_; checkout is "to be considered as part of this work" and the RFP
states "Checkout is the pricing basis".

**Scope.** One partner accountable end to end: discovery, CX/IA/UI and content
design, a reusable design system Selco can own, build over Adobe Commerce
including checkout, QA, cutover, hypercare. Design is a distinct, separately
priced deliverable. Integration is a separate procurement and price line (B).
Out of scope at launch: guest checkout (BC-01) and online age validation
(BC-02) – the build must not preclude either (PR-CHK-09).

**BRD.** 21 business requirements: BR-01–BR-16 are outcomes (trusted single
price, sell only what can be supplied, one transaction across fulfilment
methods, branch-equivalent promotions, trade-first buying, findability, one
customer view, business control of content/operations, search & AI visibility,
restricted products, measurement, honest delivery dates, data-flow control,
assisted support, branch finding). BR-17–BR-21 apply throughout: speed, equal
access, data protection, behaviour when data is unavailable, continuity.

**PRD.** The RFP states 103 requirements; the PRD tables contain **106 IDs**
(PR-LOC runs to 20, PR-FUL to 13) – raise as a clarification. Foundations come
first:

- **PR-LOC** – one postcode, captured before browsing (optional, geolocation
  allowed), derives a collection branch _and_ delivery fulfilment branch(es).
  Buyability is evaluated per method. "Not ranged" ≠ "out of stock". Buffer
  stock; "Always Available for Delivery" flag; company-level view when no
  location is given.
- **PR-PRC** – D365 account price from first sight to checkout; best price
  wins; reason for price is explained; loyalty tier named; branch price per
  fulfilment method (two prices when branches differ); standard price shown
  beside a lower customer price; price-change notice on sign-in.
- **PR-FUL** – fulfilment is a property of the **basket line**; separate
  collection/delivery add actions; same product can be two lines; basket
  grouped by method; restricted items collection-only; one order reference;
  extensible to drop ship.
- **PR-NAV, PR-PDP, PR-CHK, PR-ACC, PR-CMS, PR-OPS, PR-ANL, PR-AST** – deep
  categories, add from listing, multi-facet filters, infinite loading that
  stays crawlable, calculators driven by product data, basket preview,
  sign-in deferred to checkout, cross-channel order history and invoices,
  business-managed content, redirects, indexing control, a rebuilt GA4
  implementation, assisted help.
- **PR-XCT** – CWV at p75 mobile (LCP < 2.5 s, INP < 200 ms, CLS < 0.1) on
  listing and product pages _with location and account pricing active_,
  evidenced from field data; WCAG 2.2 AA including CMS content and third-party
  embeds; current + previous major Chrome, Safari, Edge, Firefox desktop,
  Safari iOS, Chrome Android; mobile-first, nothing requires a desktop; card
  data never enters Selco systems (Adyen tokens); UK GDPR. **PR-XCT-10:** when
  price, availability or promotion data can't be retrieved, say so; never show
  a fallback as current; purchase is prevented against unknown availability.

**Parity.** Functions carry over, appearance does not. Reference point: live
site 28/09/2026 12:00. Component-relevant items: ex/inc VAT price display
(PS-GLB-10), alternative unit-of-measure price e.g. "per m" (PS-CAT-10), three
suggested products in the mega menu (PS-GLB-03), basket preview on add (new,
PS-BSK-06), login needing a current reCAPTCHA (PS-ACC-06). Five excluded
defects (PS-DEF-01–05) must not be reproduced.

**Integrations.** D365 (products, price, promotions, stock, customers, credit,
orders, invoices), Snow.io middleware (decommissioning under review), Akeneo
(PIM), Fredhopper (search, collections), Emarsys (email, recommendations),
Adyen (payments), Yotpo (reviews), "Locate" address lookup (assumed Loqate –
to confirm; new API required), Google geolocation (postcode → nearest
branch), Cloudflare, GA4, FullStory, Meta, Google Tag Manager. New needs
N01–N14 cover live account/branch pricing, best-price adjudication,
promotions, loyalty tier, per-branch stock, postcode → branch mapping, range,
mixed-fulfilment orders and in-branch history. Price and stock must be right
"at the moment the customer looks", including on listings.

## Open questions we are carrying

See the "Open questions" section of the [README](../README.md).
