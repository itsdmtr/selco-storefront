# 0005 – DTCG tokens → Style Dictionary → CSS custom properties + Tailwind v4 `@theme`

- **Status:** Accepted
- **Date:** 03/11/2026
- **PRD / BRD:** RFP §6 (design system), PR-XCT-04 (contrast), PR-AST-01

## Context

Hyvä 1.5 uses Tailwind v4, which is CSS-first: there is no
`tailwind.config.js`; the theme is declared in a `@theme {}` block. Hyvä also
ships its own `hyva-tokens` importer that reads DTCG-style JSON into
`generated/hyva-tokens.css`.

## Decision

- Source of truth: `design-system/tokens/*.tokens.json` in W3C DTCG format
  (`$value`, `$type`, `$description`). Every placeholder value carries
  `TODO: from Figma` in its description.
- Build: Style Dictionary v5 (`pnpm tokens:build`) produces
  - `design-system/build/dist/tokens.css` – `:root` custom properties
    prefixed `--ds-*`, with a `prefers-reduced-motion` override;
  - `design-system/build/dist/tailwind-theme.css` – a Tailwind v4
    `@theme inline` block mapping Tailwind namespaces (`--color-*`,
    `--font-*`, `--text-*`, `--spacing`, `--radius-*`, `--shadow-*`,
    `--breakpoint-*`, `--ease-*`, `--z-*`) to the `--ds-*` properties;
  - copies of both into the Hyvä child theme's `web/tailwind/selco/`.
- Semantic colour names follow Hyvä's default theme (`primary`,
  `on-primary`, `secondary`, `ink`, `fg`, `bg`, `surface`) so Hyvä and UI
  Library classes keep working.
- `pnpm tokens:check` asserts WCAG contrast for declared foreground/
  background pairs.

## Consequences

- One change in a token file flows to both layers after one build.
- We don't use `hyva-tokens` for our values; Hyvä's own defaults are
  overridden by our `@theme`. Revisit if Hyvä's importer gains features we need.

## Alternatives considered

- `hyva-tokens` only – Magento-only, no output for Layer A.
- Tokens Studio JSON – Figma-plugin-specific; DTCG is the open format.
