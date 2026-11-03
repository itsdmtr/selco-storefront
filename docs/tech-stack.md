# Tech stack and pinned versions

Checked against live documentation on **03/11/2026**. Re-check before any
upgrade – don't rely on memory. Rationale is in [docs/decisions](decisions/).

## Layer B – Adobe Commerce + Hyvä (production-shaped)

| Item                        | Target                                                                                           | Source                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Adobe Commerce              | **2.4.8-p5**                                                                                     | https://experienceleague.adobe.com/en/docs/commerce-operations/installation-guide/system-requirements |
| PHP                         | **8.4**                                                                                          | as above; Hyvä supports 8.1–8.4: https://docs.hyva.io/hyva-themes/getting-started/index.html          |
| MariaDB                     | **11.4** (MySQL 8.4 also supported; PostgreSQL is not)                                           | Adobe system requirements, as above                                                                   |
| OpenSearch                  | **3.x**                                                                                          | Adobe system requirements, as above                                                                   |
| Hyvä Theme                  | **1.5.3** (12/10/2026), parent **`Hyva/default-csp`**                                            | https://docs.hyva.io/hyva-themes/upgrading/changelog-default-theme.html                               |
| Hyvä licence                | Theme is open source (OSL-3.0) since 10/11/2025; packagist key is free                           | https://docs.hyva.io/hyva-themes/getting-started/index.html                                           |
| `@hyva-themes/hyva-modules` | 1.5.x                                                                                            | https://docs.hyva.io/hyva-themes/working-with-tailwindcss/using-hyva-modules/index.html               |
| Hyvä UI Library             | 2.9.0 – **commercial, not licensed yet**                                                         | https://docs.hyva.io/hyva-ui-library/what-is-the-hyva-ui-library.html                                 |
| Hyvä Checkout               | 3.0.1 (Magewire 3) – **commercial, assumed** ([ADR 0009](decisions/0009-checkout-assumption.md)) | https://docs.hyva.io/hyva-checkout/getting-started/index.html                                         |
| Hyvä Enterprise             | Not in play yet (B2B coverage unconfirmed)                                                       | https://docs.hyva.io/hyva-enterprise/index.html                                                       |
| Local environment           | **DDEV** ≥ 1.25                                                                                  | https://docs.ddev.com/en/stable/users/quickstart/                                                     |

Why not 2.4.9: it requires PHP 8.5, which Hyvä Theme 1.5.3 does not yet list.

## Shared front-end toolchain (both layers)

| Item             | Version                                                                   | Source / note                                                                     |
| ---------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Node.js          | **22 LTS** (`.nvmrc`); Hyvä needs ≥ 20                                    | https://docs.hyva.io/hyva-themes/getting-started/index.html                       |
| Tailwind CSS     | **4.3.x**, CSS-first (`@theme`), no `tailwind.config.js`                  | https://docs.hyva.io/hyva-themes/working-with-tailwindcss/supported-versions.html |
| Alpine.js        | **3.14.3, CSP build** (`@alpinejs/csp`) – matches what Hyvä 1.5.3 bundles | https://docs.hyva.io/hyva-themes/writing-code/csp/alpine-csp.html                 |
| Style Dictionary | 5.7.x (DTCG input)                                                        | https://styledictionary.com/info/dtcg/                                            |
| pnpm             | 12.x workspaces                                                           | –                                                                                 |

## Layer A – prototype

| Item                            | Version                                                                    |
| ------------------------------- | -------------------------------------------------------------------------- |
| Vite                            | 8.x                                                                        |
| Nunjucks                        | 3.2.x (partials, one per component)                                        |
| Supabase CLI                    | 3.0.x (local, Docker) – https://supabase.com/docs/guides/local-development |
| `@supabase/supabase-js`         | 2.x                                                                        |
| Supabase MCP (local, read-only) | https://supabase.com/docs/guides/getting-started/mcp                       |

## Quality tooling

| Item                           | Version                                               |
| ------------------------------ | ----------------------------------------------------- |
| Playwright                     | 1.64.x (Chromium, WebKit, Firefox + mobile viewports) |
| @axe-core/playwright           | 4.14.x                                                |
| Lighthouse CI                  | 0.16.x                                                |
| Vitest                         | 5.x                                                   |
| ESLint                         | 10.x + `@html-eslint`                                 |
| Stylelint                      | 18.x                                                  |
| Prettier                       | 3.x + `prettier-plugin-tailwindcss`                   |
| lint-staged + simple-git-hooks | pre-commit                                            |

## Hyvä conventions we follow in Layer A

- Alpine components are registered with `Alpine.data()` inside `alpine:init`
  and referenced without parentheses: `x-data="initMiniBasket"`.
- No inline expressions or assignments in directives (`!open`, `open = false`,
  ternaries). Use methods.
- Methods take no arguments; pass values via `data-*` attributes.
- No `x-model`; use `:value` + `@input`. No `x-html`.
- Object `:class` bindings come from a method.
- No getters for bound state: the CSP build doesn't track reactivity through them. Keep derived flags as plain properties updated by methods.
- Modals use the native `<dialog>` element (Hyvä 1.5 `x-htmldialog` pattern).
- Recommended post-install config (Layer B): legacy captcha off, use reCAPTCHA;
  HTML minify, JS merge/bundle/minify/move-to-bottom and CSS merge/minify all
  **off** for Hyvä store views; required GraphQL modules enabled. See
  [magento/README.md](../magento/README.md).

## Dependency policy

pnpm 12 refuses versions published less than a day ago (minimum release age).
Don't bypass it with `minimumReleaseAgeExclude`; pin the previous release
instead. Only packages listed under `allowBuilds` in `pnpm-workspace.yaml` may
run install scripts.
