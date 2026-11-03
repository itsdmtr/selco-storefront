# Design system

Design tokens in [W3C DTCG](https://www.designtokens.org/) format are the
single source of truth for both layers (ADR 0005).

```
tokens/
  color.tokens.json       neutral + status primitives, semantic colours
  typography.tokens.json  families, weights, sizes, line heights
  layout.tokens.json      spacing, radius, size (incl. 24 px target), breakpoints, z-index
  effects.tokens.json     shadow, motion (duration, easing)
build/
  build.mjs               Style Dictionary v5 → dist/tokens.css + dist/tailwind-theme.css,
                          then copies both into the Hyvä child theme
  check-contrast.mjs      WCAG contrast assertions for required pairs
```

**Every value is a neutral placeholder – `TODO: from Figma`.** None of them
are Selco brand colours or fonts. Semantic colour names follow Hyvä's default
theme so Hyvä and UI Library markup keep working.

```bash
pnpm tokens:build   # from the repo root
pnpm tokens:check
```

## Using tokens

- In Tailwind: `bg-primary`, `text-on-primary`, `text-ink-muted`,
  `border-border`, `rounded-md`, `shadow-lg`, `ease-out`, `font-sans`.
- Values without a Tailwind namespace use the arbitrary-property shorthand:
  `z-(--z-modal)`, `duration-(--duration-base)`, `min-h-(--size-target)`.
- In plain CSS: `var(--ds-color-semantic-primary)`.

Motion durations become `0ms` under `prefers-reduced-motion: reduce`.

Adding or renaming a token needs the Principal Product Designer's approval.
Figma import workflow: ADR 0006.
