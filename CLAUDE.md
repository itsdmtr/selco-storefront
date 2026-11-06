# CLAUDE.md – Selco storefront

## Purpose

Foundation for **Selco Builders Warehouse**'s new eCommerce storefront: a
responsive, mobile-first trade and DIY site on **Adobe Commerce + Hyvä**. We
are bidding (RFP SELCO-ECOM-RFP-2026); this repo turns Figma concepts into
working front-end code. The Principal Product Designer leads; Figma designs
arrive later.

Context and RFP summary: [docs/context.md](docs/context.md). Source RFP pack
(read-only, confidential): `/Users/dmytro.ivanov/Projects/selco-internal/RFP/`.
**Never write to `selco-internal`.**

## Architecture (two layers, one design system)

- `design-system/` – DTCG tokens (source of truth) → Style Dictionary →
  `build/dist/tokens.css` (`--ds-*` custom properties) + `tailwind-theme.css`
  (Tailwind v4 `@theme`). Copied into the Hyvä theme on build.
- `prototype/` – **Layer A**: Vite + Tailwind 4 + Alpine CSP + Nunjucks
  partials. Component gallery and data demos. Magento-free.
- `supabase/` – data for Layer A only (migrations, seed, RLS).
- `magento/` – **Layer B**: DDEV + Adobe Commerce 2.4.8-p5 + Hyvä child theme
  `Selco/default` (parent `Hyva/default-csp`). Scaffolded, not installed.
- `docs/decisions/` – ADRs. Read the relevant ADR before changing a decision.

## Stack (pinned – see docs/tech-stack.md for sources)

Adobe Commerce 2.4.8-p5 · PHP 8.4 · MariaDB 11.4 · OpenSearch 3 · Hyvä Theme
1.5.3 · Tailwind 4.3.x · Alpine 3.14.3 (`@alpinejs/csp`) · Node 22 · pnpm 12 ·
Style Dictionary 5 · Supabase CLI 3 · Playwright · Vitest.

Docs: https://docs.hyva.io · https://docs.hyva.io/hyva-themes/writing-code/csp/alpine-csp.html ·
https://docs.hyva.io/hyva-ui-library/ · https://supabase.com/docs/guides/local-development ·
https://supabase.com/docs/guides/database/postgres/row-level-security

## Commands

```bash
pnpm install                 # once; Node 22 (`nvm use`)
pnpm dev                     # tokens + prototype at http://localhost:5173
pnpm build                   # tokens + static prototype build
pnpm tokens:build            # rebuild tokens for both layers
pnpm tokens:check            # WCAG contrast check on token pairs
pnpm test                    # unit tests (Vitest)
pnpm test:e2e                # Playwright: desktop Chrome + iPhone Safari (journey pages)
pnpm test:e2e:all            # …plus Firefox, desktop Safari, Android Chrome
pnpm test:a11y               # axe + focus/target-size/reduced-motion
pnpm lhci                    # Lighthouse CI (mobile budgets)
pnpm lint / pnpm format      # ESLint + Stylelint + Prettier
pnpm db:start | db:stop      # local Supabase (Docker)
pnpm db:reset                # re-apply migrations + seed
pnpm db:types                # regenerate prototype/src/data/database.types.ts
pnpm magento:setup           # Layer B install (needs keys – ask first)
pnpm magento:up | magento:down
```

## Supabase rules

- Prototype data only. **Never** the production database – Adobe Commerce is
  MySQL/MariaDB and D365 is the system of record (ADR 0002).
- Schema changes **only** via new files in `supabase/migrations/`
  (`supabase migration new <name>`). Never via Studio/dashboard.
- **RLS on every table**, with policies for anon, DIY and trade personas.
- Seed data is fictional only: invented products/SKUs, generic branch names,
  fake but valid-format UK postcodes, no personal data.
- Components never query tables. All access goes through
  `prototype/src/data/` (Adobe Commerce GraphQL-shaped results).
- Ask before creating or linking a hosted project; if approved, region
  **eu-west-2 (London)**.
- Local stack uses ports **55321–55329** (not the 543xx defaults) so it can
  run beside other Supabase projects. Studio: http://127.0.0.1:55323.
- The Supabase MCP server is local and read-only (`.mcp.json`,
  `?read_only=true` – verified to reject writes).

## Conventions

- Hyvä patterns: server-rendered HTML first, minimal JS, Tailwind utilities,
  Alpine for behaviour. **No jQuery, Knockout, RequireJS or LESS.**
- Alpine is **CSP-safe**: `Alpine.data()` in `alpine:init`; `x-data="name"`
  without parentheses; no inline expressions/assignments; methods take no
  arguments (use `data-*`); no `x-model` (use `:value` + `@input`); no
  `x-html`; object `:class` from a method; no getters for bound state (the
  CSP build doesn't track reactivity through them – use plain properties).
- One Nunjucks partial per component in `prototype/src/partials/`, named after
  its Hyvä template boundary. Partials must port to `.phtml` with markup and
  classes unchanged.
- Use semantic token utilities (`bg-primary`, `text-ink`), never raw hex or
  arbitrary values. New token → ask first.
- Modals/drawers use native `<dialog>`.
- Animations ease-out by default; all motion respects
  `prefers-reduced-motion`.

## Non-negotiables

- **WCAG 2.2 AA** (PR-XCT-04): visible focus, 24×24 px minimum targets,
  contrast, no information by colour alone, keyboard and screen-reader
  operable, reflow at 320 px.
- **CWV budgets** (PR-XCT-01): LCP < 2.5 s, INP < 200 ms, CLS < 0.1 at p75
  mobile, with location and account pricing active.
- **PR-XCT-10:** price/stock/promotion that couldn't be retrieved shows an
  explicit "temporarily unavailable" state; never a fallback as current;
  add-to-basket disabled (ADR 0010).
- **Mobile-first**; nothing requires a desktop. Test at 360, 768, 1280, 1440.
- **UK conventions:** British English everywhere; `en-GB`; GBP via
  `prototype/src/lib/format.ts`; DD/MM/YYYY; UK postcode helper; ex. VAT /
  inc. VAT helper. Never format prices by hand.

## Figma workflow

When given a Figma link or frame:

1. Read it (Figma MCP: `get_design_context`, `get_variable_defs`).
2. Map every value to existing tokens and every element to existing
   partials first. Extend before creating.
3. List anything that needs a **new token or component** and get approval
   before adding it.
4. Implement in `prototype/`, all states, then update
   `docs/requirements-map.md`.
   Token import process: ADR 0006.

## Traceability

Every component and template lists the PRD IDs it serves in
`docs/requirements-map.md` (ID → Figma frame → partial → test → status), and
in a comment at the top of the partial.

## Rules

- **Hosting (ADR 0012, revised 06/11/2026):** one remote – the private
  GitHub repo `itsdmtr/selco-storefront`; the static prototype deploys to
  Vercel from it (Root Directory `prototype`, `prototype/vercel.json`). The production URL is public (Hobby plan),
  so pages stay `noindex` and nothing confidential goes into the build. No
  hosted Supabase or other cloud services; local servers bind to
  localhost/127.0.0.1. Ask before changing hosting, visibility or protection.

- Never invent Selco brand assets (logo, colours, fonts), facts, prices,
  branches or data. Placeholders are marked `TODO: from Figma` or
  `ASSUMPTION:`.
- Never commit secrets, licence keys, `.env`, `auth.json`, or RFP content
  (PDFs or copied text). Repo stays private (ADR 0012).
- Respect pnpm's minimum release age; never add `minimumReleaseAgeExclude`.
- Ask before adding a dependency, creating cloud resources, or anything
  needing Adobe/Hyvä credentials or licences.
- Conventional Commits, small reviewable steps; record significant choices
  as ADRs.
