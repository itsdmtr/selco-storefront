# 0012 – Confidentiality and repo hosting

- **Status:** Accepted – revised 06/11/2026 (private GitHub remote, Vercel deploys)
- **Date:** 03/11/2026

## Context

The RFP pack is confidential to invited bidders (RFP §15).

## Decision

- RFP documents stay in `/Users/dmytro.ivanov/Projects/selco-internal` and are
  referenced by path only. `*.pdf` is gitignored.
- `docs/context.md` holds our own summary; requirement IDs are used for
  traceability, titles are paraphrased.
- **Hosting (revised 06/11/2026):** the repo has one remote, the **private**
  GitHub repository `itsdmtr/selco-storefront`, and the static prototype is
  deployed to **Vercel** from it (Hobby plan, connected in the Vercel
  dashboard; Root Directory `prototype`, config in `prototype/vercel.json`). Pushes to `main` deploy production;
  other branches and pull requests deploy previews. CI (GitHub Actions) runs
  on push and pull request with read-only permissions and no secrets.
- **Protection – accepted risk:** on the Hobby plan only preview deployments
  sit behind Vercel Authentication; the **production URL is public** to
  anyone who has it (user's decision, 06/11/2026). Mitigation: nothing is
  indexed – `X-Robots-Tag: noindex, nofollow, noarchive` on every response,
  `robots.txt` disallows all, every page has `<meta name="robots"
content="noindex, nofollow">`. Don't share the production URL publicly;
  move to Pro with "All Deployments" protection before sharing client work
  more widely.
- **What's deployed:** only the customer journey – home, listing, one page
  per product (`src/site/product/`), basket, checkout and confirmation (`SITE_ONLY=1` in the Vercel build
  command filters the pages in `vite.config.js`; `/` redirects to the
  homepage). Galleries, wireframes, the design-drafts index, the data demo
  and review aids (the draft review bar, the basket's scenario picker) are
  left out. Local builds and tests still build every page.
- **Hard refresh resets the prototype on Vercel too:** `prototype/middleware.js`
  (Vercel Routing Middleware, `@vercel/functions`) applies the dev server's
  rule from `prototype/hard-reload-rule.js` – a page request with
  `no-cache` gets the short-lived reset cookie. It reads request headers
  only; nothing is stored or logged.
- Still local only: Supabase (no hosted project) and anything that needs
  credentials or licence keys, including the data demo (`/data-demo.html`),
  which isn't deployed.
- Originally (03/11/2026) everything ran on localhost: no git
  remote, no hosted Supabase, no cloud environments or deploys. Local
  services must bind to 127.0.0.1 only. Supabase's Docker containers publish
  on all interfaces by default; set Docker's default bind address to
  127.0.0.1 (Docker Desktop → Settings → Docker Engine → `"ip": "127.0.0.1"`).
- The remote must stay **private**. Nothing from the RFP may go to a public
  remote or into a deployment; `docs/context.md` (our RFP summary) is not
  part of the build.
- No real Selco brand assets, data, prices, branches or customer data.
