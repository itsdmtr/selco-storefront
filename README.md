# Selco storefront

Front-end foundation for Selco Builders Warehouse's new eCommerce storefront
(Adobe Commerce + Hyvä). Mobile-first, WCAG 2.2 AA, trade and DIY.

> Confidential bid work. Keep this repo private. See
> [ADR 0012](docs/decisions/0012-confidentiality-and-hosting.md).

| Folder                             | What                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------ |
| [`design-system/`](design-system/) | DTCG tokens and the build that feeds both layers                         |
| [`prototype/`](prototype/)         | Layer A – Vite + Tailwind 4 + Alpine CSP component gallery and data demo |
| [`supabase/`](supabase/)           | Prototype data: migrations, RLS, fictional seed, personas                |
| [`magento/`](magento/)             | Layer B – DDEV + Adobe Commerce + Hyvä child theme (scaffold)            |
| [`docs/`](docs/)                   | Context, tech stack, ADRs, requirements map                              |

## Getting started

Everything runs on localhost: no remote, no hosted services (ADR 0012).

Requirements: Node 22 (`nvm use`), pnpm 12, Docker (for Supabase), DDEV (only
for Layer B).

```bash
pnpm install
pnpm dev                 # gallery at http://localhost:5173
```

Draft wireframes for the priority journeys (structure only, annotated with
PRD IDs): http://localhost:5173/wireframes/index.html, plus a mobile + desktop
side-by-side viewer.

Real prototype, built from the Figma designs (ADR 0016):
http://localhost:5173/site/index.html – homepage header and banners so far.

Design drafts (layout and behaviour on neutral tokens; brand comes from Figma):
http://localhost:5173/design/index.html – product card options and the
listing page (ADR 0013).

Data demo (needs Docker):

```bash
pnpm db:start            # local Supabase; prints URL and anon key
cp prototype/.env.example prototype/.env.local   # paste the anon key
pnpm db:reset            # migrations + fictional seed + test personas
pnpm dev                 # open /data-demo.html
```

Quality checks:

```bash
pnpm lint
pnpm test
pnpm exec playwright install   # first time only
pnpm test:e2e
pnpm test:a11y
pnpm lhci
```

All commands are listed in [CLAUDE.md](CLAUDE.md#commands).

## Open questions

1. Adobe Commerce repo keys and Hyvä UI Library / Checkout / Enterprise
   licences for the pitch – or Layer A only until award? _(Assumed: Layer A only.)_
2. Hyvä Checkout vs Adobe Commerce default checkout. _(Assumed: Hyvä Checkout
   3.x – ADR 0009; Adyen CSP compatibility to confirm.)_
3. Hyvä Enterprise / Adobe B2B for company accounts, quotes, requisition
   lists. _(Not assumed; Hyvä's docs don't list B2B coverage per feature.)_
4. Git hosting and CI. _(Local only; GitHub Actions workflow ready for a
   private repo.)_
5. Hosted Supabase for sharing with Selco. _(Local only; eu-west-2 if
   approved.)_
6. Clarifications for Selco: 106 vs 103 PRD IDs; "Locate" = Loqate?; block
   add-to-basket on unknown price (ADR 0010).
