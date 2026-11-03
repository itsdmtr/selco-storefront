# Layer B – Adobe Commerce + Hyvä (scaffold)

**Status: scaffolded, not installed.** Installing needs licence keys. Ask
before using any credentials (CLAUDE.md).

| What                                             | Where                                                    |
| ------------------------------------------------ | -------------------------------------------------------- |
| DDEV config (PHP 8.4, MariaDB 11.4, Node 22)     | `.ddev/config.yaml`                                      |
| Credentials template                             | `.env.example` → copy to `.env` (gitignored)             |
| Install script                                   | `bin/setup.sh` (`pnpm magento:setup` from the repo root) |
| Child theme `Selco/default` → `Hyva/default-csp` | `app/design/frontend/Selco/default/`                     |

Why DDEV: [ADR 0008](../docs/decisions/0008-local-adobe-commerce-env.md).
Why the CSP parent: [ADR 0003](../docs/decisions/0003-hyva-csp-parent-theme.md).
Versions: [docs/tech-stack.md](../docs/tech-stack.md).

## What you need first

1. **Adobe Commerce access keys** for repo.magento.com (Commerce Marketplace →
   My Profile → Access Keys) on an account with an Adobe Commerce licence.
   To explore Hyvä without them, set `MAGENTO_EDITION=community` (Magento Open
   Source). That is not the target platform.
2. **Hyvä packagist key**: free since the theme went open source. Create it
   in your hyva.io account and note the project name.
3. **Optional commercial Hyvä products**: Checkout (`HYVA_CHECKOUT=1`), UI
   Library (`HYVA_UI_LIBRARY=1`), Enterprise (not scripted; B2B coverage to
   be confirmed with Hyvä).
4. [DDEV](https://docs.ddev.com/en/stable/users/install/) and ~8 GB free for
   Docker. Stop local Supabase (`pnpm db:stop`) if memory is tight.

## Install

```bash
cp magento/.env.example magento/.env   # fill in approved values
pnpm magento:setup
```

The script:

1. Starts DDEV and adds OpenSearch (`ddev/ddev-opensearch`).
2. Stores repo.magento.com auth in DDEV's global composer auth (never in git)
   and creates the `MAGENTO_VERSION` project.
3. Runs `setup:install` with en_GB, GBP and Europe/London.
4. Adds Hyvä's private packagist and requires
   `hyva-themes/magento2-default-theme-csp:^1.5.3`.
5. Copies the parent theme's `web/` folder into `Selco/default` (our files
   are kept). It then appends `@import './selco-tokens.css';` to the end of
   `tailwind-source.css`, so the shared tokens override Hyvä's defaults.
6. Runs `pnpm tokens:build` (repo root), then `npm install && npm run build`
   in the theme's `web/tailwind`.
7. Applies Hyvä's recommended config
   ([docs](https://docs.hyva.io/hyva-themes/getting-started/index.html)):
   - legacy Magento captcha off (`customer/captcha/enable 0`). Use Google
     reCAPTCHA instead; parity PS-ACC-06 requires a current one, and its keys
     are still needed.
   - HTML minify, JS merge/bundle/minify/move-to-bottom and CSS merge/minify
     all **off**.
   - any disabled `*GraphQl` modules enabled (Hyvä relies on them).
8. Assigns `Selco/default` at **website** scope, as Hyvä recommends.
9. Optionally deploys sample data (`SAMPLE_DATA=1`). It's Luma-shaped and only
   useful for smoke tests.

Afterwards: https://selco-storefront.ddev.site/ (admin at `/admin`).

```bash
pnpm magento:up      # ddev start
pnpm magento:down    # ddev stop
```

## Theme development

```bash
pnpm tokens:build                                   # from repo root
cd magento/app/design/frontend/Selco/default/web/tailwind
npm run watch
```

Port components from `prototype/src/partials/*.njk` into `.phtml` templates in
this theme. Keep markup and Tailwind classes unchanged; replace the data
binding with View Models / GraphQL. Alpine components already follow Hyvä's
CSP rules.
