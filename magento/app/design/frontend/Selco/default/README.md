# Selco/default

Hyvä child theme. Parent: `Hyva/default-csp`.

- `registration.php`, `theme.xml`, `composer.json`: theme registration.
- `web/tailwind/hyva.config.json`: includes the parent theme's templates in
  the Tailwind scan.
- `web/tailwind/selco-tokens.css`: imports the shared design tokens
  (`./selco/`, copied by `pnpm tokens:build`).

The rest of `web/` is copied from the parent by `bin/setup.sh`, as the Hyvä
child-theme docs describe:
https://docs.hyva.io/hyva-themes/building-your-theme/index.html
