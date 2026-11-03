# 0011 – Quality gates from day one

- **Status:** Accepted
- **Date:** 03/11/2026
- **PRD / BRD:** PR-XCT-01, PR-XCT-03, PR-XCT-04, PR-AST-01

## Decision

- **Accessibility:** axe-core via Playwright on every gallery page (WCAG 2.0/
  2.1/2.2 A and AA tags); custom checks for visible focus, 24×24 px minimum
  target size (SC 2.5.8) and reduced motion; `@html-eslint` for HTML/ARIA;
  token contrast check.
- **Performance:** Lighthouse CI, mobile profile, budgets LCP < 2500 ms,
  CLS < 0.1, TBT < 200 ms (lab proxy for INP). These are an early-warning
  lab proxy; PR-XCT-01 acceptance is **field data at p75** with location and
  account pricing active, which needs RUM on a real environment.
- **Cross-browser:** Playwright projects for Chromium, WebKit, Firefox, Pixel
  and iPhone viewports; layout checks at 360, 768, 1280, 1440 px.
- **Code quality:** Prettier (+ Tailwind class sorting), ESLint, Stylelint,
  lint-staged pre-commit, GitHub Actions workflow.

## Consequences

Manual testing (screen readers, zoom/reflow, colour-vision deficiency) is
still required for conformance evidence – automated checks catch a minority
of WCAG failures.
