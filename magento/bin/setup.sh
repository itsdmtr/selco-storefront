#!/usr/bin/env bash
# Layer B: install Adobe Commerce + Hyvä into ./magento with DDEV and apply
# Selco/default. Requires licence keys – do NOT run until they're approved
# (CLAUDE.md). Re-runnable: each step checks whether it's already done.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
THEME="$HERE/app/design/frontend/Selco/default"
cd "$HERE"

say() { printf '\n\033[1m▸ %s\033[0m\n' "$*"; }
die() { printf '\n\033[31m✗ %s\033[0m\n' "$*" >&2; exit 1; }
confirm() { read -r -p "$1 [y/N] " a; [[ "$a" =~ ^[Yy]$ ]]; }

# --- Preconditions -----------------------------------------------------------
command -v ddev >/dev/null || die "DDEV is not installed: https://docs.ddev.com/en/stable/users/install/"
[[ -f .env ]] || die "magento/.env is missing. Copy magento/.env.example and fill in approved keys."
# shellcheck disable=SC1091
set -a; source .env; set +a

: "${MAGENTO_EDITION:=enterprise}"
: "${MAGENTO_VERSION:=2.4.8-p5}"
[[ -n "${MAGENTO_PUBLIC_KEY:-}" && -n "${MAGENTO_PRIVATE_KEY:-}" ]] || die "MAGENTO_PUBLIC_KEY / MAGENTO_PRIVATE_KEY are empty."
[[ -n "${HYVA_PACKAGIST_KEY:-}" && -n "${HYVA_PACKAGIST_PROJECT:-}" ]] || die "HYVA_PACKAGIST_KEY / HYVA_PACKAGIST_PROJECT are empty."
[[ -n "${ADMIN_PASSWORD:-}" ]] || die "ADMIN_PASSWORD is empty (local test value)."

case "$MAGENTO_EDITION" in
  enterprise) PROJECT="magento/project-enterprise-edition" ;;
  community)  PROJECT="magento/project-community-edition" ;;
  *) die "MAGENTO_EDITION must be enterprise or community." ;;
esac

say "This will install $PROJECT=$MAGENTO_VERSION with Hyvä (Hyva/default-csp) into $HERE"
confirm "Continue?" || exit 0

# --- Environment -------------------------------------------------------------
say "Starting DDEV (PHP 8.4, MariaDB 11.4, Node 22)"
ddev start
if ! ddev add-on list --installed 2>/dev/null | grep -q opensearch; then
  say "Adding OpenSearch"
  ddev add-on get ddev/ddev-opensearch
  ddev restart
fi

# --- Adobe Commerce ----------------------------------------------------------
say "Configuring repo.magento.com credentials (stored in DDEV's composer auth, not in git)"
ddev composer config --global --auth http-basic.repo.magento.com "$MAGENTO_PUBLIC_KEY" "$MAGENTO_PRIVATE_KEY"

if [[ ! -f bin/magento ]]; then
  say "Creating project $PROJECT=$MAGENTO_VERSION"
  ddev composer create-project --repository https://repo.magento.com/ "$PROJECT=$MAGENTO_VERSION" --no-interaction
fi

if ! ddev exec bin/magento setup:db:status >/dev/null 2>&1; then
  say "Installing Adobe Commerce"
  ddev exec bin/magento setup:install \
    --base-url="https://selco-storefront.ddev.site/" \
    --db-host=db --db-name=db --db-user=db --db-password=db \
    --search-engine=opensearch --opensearch-host=opensearch --opensearch-port=9200 \
    --admin-firstname=Local --admin-lastname=Admin \
    --admin-email="$ADMIN_EMAIL" --admin-user="$ADMIN_USER" --admin-password="$ADMIN_PASSWORD" \
    --language=en_GB --currency=GBP --timezone=Europe/London --use-rewrites=1 \
    --backend-frontname=admin
fi

# --- Hyvä ----------------------------------------------------------------------
say "Configuring Hyvä private packagist"
ddev composer config --auth http-basic.hyva-themes.repo.packagist.com token "$HYVA_PACKAGIST_KEY"
ddev composer config repositories.private-packagist composer "https://hyva-themes.repo.packagist.com/$HYVA_PACKAGIST_PROJECT/"
ddev composer require --no-interaction "hyva-themes/magento2-default-theme-csp:^1.5.3"

if [[ "${HYVA_CHECKOUT:-0}" == "1" ]]; then
  say "Installing Hyvä Checkout 3.x (licensed)"
  ddev composer require --no-interaction "hyva-themes/magento2-hyva-checkout:^3.0"
fi
if [[ "${HYVA_UI_LIBRARY:-0}" == "1" ]]; then
  say "Installing Hyvä UI Library as a dev dependency (copy components in; don't clone the library)"
  ddev composer require --dev --no-interaction "hyva-themes/hyva-ui"
fi

ddev exec bin/magento setup:upgrade

# --- Selco theme ---------------------------------------------------------------
say "Copying the parent theme's web/ folder into Selco/default (existing Selco files are kept)"
cp -Rn vendor/hyva-themes/magento2-default-theme-csp/web/. "$THEME/web/"
if ! grep -q "selco-tokens.css" "$THEME/web/tailwind/tailwind-source.css"; then
  printf "\n/* Selco design tokens – must stay last so they override Hyvä defaults (ADR 0005). */\n@import './selco-tokens.css';\n" >> "$THEME/web/tailwind/tailwind-source.css"
fi

say "Building shared tokens and the theme CSS"
(cd "$ROOT" && pnpm tokens:build)
(cd "$THEME/web/tailwind" && npm install && npm run build)

# --- Recommended Hyvä configuration ------------------------------------------
# https://docs.hyva.io/hyva-themes/getting-started/index.html
say "Applying Hyvä's recommended configuration"
ddev exec bin/magento config:set customer/captcha/enable 0   # use Google reCAPTCHA instead (parity PS-ACC-06; keys needed)
for path in dev/template/minify_html dev/js/merge_files dev/js/enable_js_bundling dev/js/minify_files \
            dev/js/move_script_to_bottom dev/css/merge_css_files dev/css/minify_files; do
  ddev exec bin/magento config:set "$path" 0
done

say "Checking GraphQL modules are enabled (Hyvä relies on them)"
disabled=$(ddev exec bin/magento module:status --disabled | grep -E 'GraphQl' || true)
if [[ -n "$disabled" ]]; then
  # shellcheck disable=SC2086
  ddev exec bin/magento module:enable $disabled
  ddev exec bin/magento setup:upgrade
fi

say "Assigning Selco/default at website level (Hyvä recommends website scope)"
theme_id=$(ddev mysql -N -e "SELECT theme_id FROM theme WHERE theme_path='Selco/default' AND area='frontend';")
[[ -n "$theme_id" ]] || die "Selco/default isn't registered – check app/design/frontend/Selco/default/registration.php"
ddev exec bin/magento config:set --scope=websites --scope-code=base design/theme/theme_id "$theme_id"

if [[ "${SAMPLE_DATA:-0}" == "1" ]]; then
  say "Deploying sample data (Luma-shaped, for smoke tests only)"
  ddev exec bin/magento sampledata:deploy
  ddev exec bin/magento setup:upgrade
fi

ddev exec bin/magento cache:flush
say "Done: https://selco-storefront.ddev.site/  (admin: /admin)"
