# Requirements map

Traceability from PRD requirement → design artefact → code → test evidence.
Every component and template must have a row here for each PRD ID it serves.
Use the identifiers exactly as issued (RFP §10.1). Requirement titles are
paraphrased short labels, not copied text.

**Status:** `placeholder` (unstyled, pre-Figma) · `designed` · `built` ·
`accepted`.

| PRD ID    | Short label                                  | Figma frame | Component / template                                                                       | Test evidence                                      | Status      |
| --------- | -------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------- | ----------- |
| PR-PRC-01 | Account price everywhere                     | –           | `prototype/src/partials/price.njk`                                                         | `tests/e2e/components.spec.ts`                     | placeholder |
| PR-PRC-06 | Branch price per method                      | –           | `prototype/src/partials/price.njk`                                                         | `tests/e2e/components.spec.ts`                     | placeholder |
| PR-PRC-11 | Standard vs own price                        | –           | `prototype/src/partials/price.njk`                                                         | `tests/e2e/components.spec.ts`                     | placeholder |
| PR-LOC-05 | Buyability per method                        | –           | `prototype/src/partials/stock-badge.njk`                                                   | `tests/e2e/components.spec.ts`                     | placeholder |
| PR-LOC-06 | Not ranged state                             | –           | `prototype/src/partials/stock-badge.njk`                                                   | `tests/e2e/components.spec.ts`                     | placeholder |
| PR-LOC-14 | Availability wherever an item appears        | –           | `prototype/src/partials/product-card.njk`                                                  | `tests/e2e/components.spec.ts`                     | placeholder |
| PR-FUL-02 | Separate collect / deliver actions           | –           | `prototype/src/partials/product-card.njk`                                                  | `tests/e2e/components.spec.ts`                     | placeholder |
| PR-NAV-01 | Categories deeper than two levels            | –           | `prototype/src/partials/header.njk`                                                        | `tests/e2e/components.spec.ts`                     | placeholder |
| PR-CHK-01 | Basket preview without leaving page          | –           | `prototype/src/partials/mini-basket.njk`                                                   | `tests/e2e/components.spec.ts`                     | placeholder |
| PR-FUL-05 | Basket grouped by method                     | –           | `prototype/src/partials/mini-basket.njk`                                                   | `tests/e2e/components.spec.ts`                     | placeholder |
| PR-LOC-01 | Postcode capture, UK validation              | –           | `prototype/src/partials/form-field.njk` (`postcodeField`), `prototype/src/lib/postcode.ts` | `postcode.test.ts`, `tests/e2e/components.spec.ts` | placeholder |
| PR-LOC-02 | Both branch contexts named                   | –           | `prototype/src/partials/header.njk`, `prototype/src/data/location.ts`                      | data demo (manual)                                 | placeholder |
| PR-LOC-10 | Always available for delivery                | –           | `prototype/src/data/rules.ts`, `stock-badge.njk`                                           | `rules.test.ts`                                    | placeholder |
| PR-LOC-16 | No location → company level                  | –           | `header.njk`, `stock-badge.njk`, `prototype/src/data/catalogue.ts`                         | data demo (manual)                                 | placeholder |
| PR-LOC-18 | Buffer stock never shown as negative         | –           | `prototype/src/data/rules.ts`                                                              | `rules.test.ts`                                    | placeholder |
| PR-PRC-03 | Best price applied                           | –           | `prototype/src/data/rules.ts`                                                              | `rules.test.ts`                                    | placeholder |
| PR-PRC-04 | Why this price                               | –           | `price.njk`                                                                                | gallery (manual)                                   | placeholder |
| PR-PRC-12 | Price changed notice                         | –           | `price.njk`, `alert.njk`                                                                   | gallery (manual)                                   | placeholder |
| PR-FUL-08 | Restricted = collection only                 | –           | `stock-badge.njk`, `prototype/src/data/rules.ts`                                           | `rules.test.ts`                                    | placeholder |
| PR-FUL-10 | Free-delivery threshold basis stated         | –           | `mini-basket.njk`                                                                          | gallery (manual)                                   | placeholder |
| PR-FUL-11 | Extensible fulfilment methods                | –           | `supabase/migrations/*_trade_commerce_schema.sql` (`fulfilment_methods`)                   | schema review                                      | placeholder |
| PR-XCT-04 | WCAG 2.2 AA                                  | –           | all gallery pages                                                                          | `tests/e2e/a11y.spec.ts`                           | placeholder |
| PR-XCT-01 | Core Web Vitals                              | –           | all gallery pages                                                                          | `lighthouserc.cjs` (lab proxy only)                | placeholder |
| PR-XCT-03 | Browser and device support                   | –           | all gallery pages                                                                          | `playwright.config.ts` projects                    | placeholder |
| PR-NAV-02 | Add from listing (tile + method sheet)       | –           | `prototype/src/partials/product-tile.njk`, `add-sheet.njk`, `product-row.njk` (ADR 0013)   | `tests/e2e/design.spec.ts`                         | placeholder |
| PR-PRC-06 | Price per method on tile and sheet           | –           | `prototype/src/partials/product-tile.njk`, `prototype/src/js/components/add-sheet.js`      | `tests/e2e/design.spec.ts`                         | placeholder |
| PR-NAV-03 | Multi-facet filters, removable chips         | –           | `prototype/src/design/listing.html`                                                        | `tests/e2e/a11y.spec.ts`                           | placeholder |
| PR-NAV-04 | Load more with crawlable page links          | –           | `prototype/src/design/listing.html`                                                        | gallery (manual)                                   | placeholder |
| PR-PDP-01 | Buy box: quantity + Collect / Deliver panels | –           | `prototype/src/partials/buy-box.njk`, `prototype/src/js/components/buy-box.js` (ADR 0014)  | `tests/e2e/design.spec.ts`                         | placeholder |
| PR-PDP-02 | Calculator fills quantity                    | –           | `prototype/src/partials/buy-box.njk`                                                       | `tests/e2e/design.spec.ts`                         | placeholder |
| PR-LOC-08 | Quantity above a method's stock              | –           | `prototype/src/js/components/buy-box.js`                                                   | `tests/e2e/design.spec.ts`                         | placeholder |
| PR-LOC-11 | Stock finder from PDP                        | –           | `prototype/src/design/product.html`                                                        | `tests/e2e/design.spec.ts`                         | placeholder |
| PR-FUL-04 | Same product as two lines                    | –           | `prototype/src/design/basket.html`, `prototype/src/lib/basket.ts` (ADR 0015)               | `basket.test.ts`, `tests/e2e/design.spec.ts`       | placeholder |
| PR-FUL-06 | Move a line to the other method              | –           | `prototype/src/lib/basket.ts`, `prototype/src/js/components/basket.js`                     | `basket.test.ts`, `tests/e2e/design.spec.ts`       | placeholder |
| PR-FUL-07 | Delivery options with charges                | –           | `prototype/src/design/basket.html`                                                         | `tests/e2e/design.spec.ts`                         | placeholder |
| PR-PRC-10 | Promotion on its line                        | –           | `prototype/src/js/components/basket.js`                                                    | `basket.test.ts`                                   | placeholder |
| PR-XCT-10 | Data unavailable state                       | –           | `price.njk`, `stock-badge.njk`, `product-card.njk`                                         | `tests/e2e/components.spec.ts`                     | placeholder |

## Concepts outside the PRD

| Concept                      | Source                                    | Component / template                                                                                                                                                                                                                                                                                                                                                                                          | Test evidence                                                        | Status  |
| ---------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------- |
| Door builder                 | `docs/door-builder/door-builder-brief.md` | `prototype/src/site/door-builder.html`, `partials/site/door-builder/`, `js/components/door-builder.js`, `lib/door-builder/rules.ts`; five screens (Door type, Size & door, Lining, Function, Parts list); captured photos in `public/site/img/door-builder/` (shared with the doors pages and basket lines); in the Vercel build (linked from the Doors menu)                                                 | `prototype/src/lib/door-builder/rules.test.ts`, manual click-through | concept |
| Doors listing and door pages | `docs/door-builder/door-builder-brief.md` | `prototype/src/site/doors.html`, `site/doors/*.html` (one per door), `layouts/door.njk`, `partials/site/doors.njk`, `js/components/door-page.js`; data from the builder's fixture (no descriptions, stock or per-size prices); the door page's "Build the complete door" card opens the builder with that door and size (`?door=&size=`); Doors menu "Shop all" and door types link here; in the Vercel build | axe (0 violations), manual click-through                             | concept |

<!-- Template row:
| PR-XXX-00 | Short label | Figma link | path/to/component | path/to/test | placeholder |
-->
