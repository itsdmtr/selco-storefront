# Requirements map

Traceability from PRD requirement → design artefact → code → test evidence.
Every component and template must have a row here for each PRD ID it serves.
Use the identifiers exactly as issued (RFP §10.1). Requirement titles are
paraphrased short labels, not copied text.

**Status:** `placeholder` (unstyled, pre-Figma) · `designed` · `built` ·
`accepted`.

| PRD ID    | Short label                           | Figma frame | Component / template                               | Test evidence                       | Status      |
| --------- | ------------------------------------- | ----------- | -------------------------------------------------- | ----------------------------------- | ----------- |
| PR-PRC-01 | Account price everywhere              | –           | `prototype/src/partials/price.njk`                 | `tests/e2e/components.spec.ts`      | placeholder |
| PR-PRC-06 | Branch price per method               | –           | `prototype/src/partials/price.njk`                 | `tests/e2e/components.spec.ts`      | placeholder |
| PR-PRC-11 | Standard vs own price                 | –           | `prototype/src/partials/price.njk`                 | `tests/e2e/components.spec.ts`      | placeholder |
| PR-LOC-05 | Buyability per method                 | –           | `prototype/src/partials/stock-badge.njk`           | `tests/e2e/components.spec.ts`      | placeholder |
| PR-LOC-06 | Not ranged state                      | –           | `prototype/src/partials/stock-badge.njk`           | `tests/e2e/components.spec.ts`      | placeholder |
| PR-LOC-14 | Availability wherever an item appears | –           | `prototype/src/partials/product-card.njk`          | `tests/e2e/components.spec.ts`      | placeholder |
| PR-FUL-02 | Separate collect / deliver actions    | –           | `prototype/src/partials/product-card.njk`          | `tests/e2e/components.spec.ts`      | placeholder |
| PR-NAV-01 | Categories deeper than two levels     | –           | `prototype/src/partials/header.njk`                | `tests/e2e/components.spec.ts`      | placeholder |
| PR-CHK-01 | Basket preview without leaving page   | –           | `prototype/src/partials/mini-basket.njk`           | `tests/e2e/components.spec.ts`      | placeholder |
| PR-FUL-05 | Basket grouped by method              | –           | `prototype/src/partials/mini-basket.njk`           | `tests/e2e/components.spec.ts`      | placeholder |
| PR-XCT-04 | WCAG 2.2 AA                           | –           | all gallery pages                                  | `tests/e2e/a11y.spec.ts`            | placeholder |
| PR-XCT-01 | Core Web Vitals                       | –           | all gallery pages                                  | `lighthouserc.cjs` (lab proxy only) | placeholder |
| PR-XCT-03 | Browser and device support            | –           | all gallery pages                                  | `playwright.config.ts` projects     | placeholder |
| PR-XCT-10 | Data unavailable state                | –           | `price.njk`, `stock-badge.njk`, `product-card.njk` | `tests/e2e/components.spec.ts`      | placeholder |

<!-- Template row:
| PR-XXX-00 | Short label | Figma link | path/to/component | path/to/test | placeholder |
-->
