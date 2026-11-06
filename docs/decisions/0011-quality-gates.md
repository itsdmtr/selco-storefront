# 0011 – Quality gates from day one

- **Status:** Accepted – revised 06/11/2026 (lighter test suite)
- **Date:** 03/11/2026
- **PRD / BRD:** PR-XCT-01, PR-XCT-03, PR-XCT-04, PR-AST-01

## Decision

- **Accessibility:** axe-core via Playwright on every journey page (WCAG 2.0/
  2.1/2.2 A and AA tags); custom checks for visible focus, 24×24 px minimum
  target size (SC 2.5.8) and reduced motion; `@html-eslint` for HTML/ARIA;
  token contrast check.
- **Performance:** Lighthouse CI, mobile profile, budgets LCP < 2500 ms,
  CLS < 0.1, TBT < 200 ms (lab proxy for INP). These are an early-warning
  lab proxy; PR-XCT-01 acceptance is **field data at p75** with location and
  account pricing active, which needs RUM on a real environment.
- **Cross-browser:** Playwright runs desktop Chromium and iPhone (WebKit) by
  default, locally and in CI; `pnpm test:e2e:all` adds Firefox, desktop
  WebKit and Pixel. No-horizontal-scroll checks at 360, 768, 1280, 1440 px.
- **Revised 06/11/2026 – proportionate testing:** this is a prototype, not
  production, so tests cover the customer journey (the six pages deployed
  to Vercel) and its behaviour; galleries, wireframes and superseded drafts
  aren't tested. Run what a change touches while working, the suite before
  a push (pushes happen only when the user asks).
- **Code quality:** Prettier (+ Tailwind class sorting), ESLint, Stylelint,
  lint-staged pre-commit, GitHub Actions workflow.

## Consequences

Manual testing (screen readers, zoom/reflow, colour-vision deficiency) is
still required for conformance evidence – automated checks catch a minority
of WCAG failures.
