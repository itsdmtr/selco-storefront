# 0016 – Real prototype from Figma

- **Status:** Accepted
- **Date:** 04/11/2026

## Context

Visual design now comes from Figma ("Selco – E-com Platform (Web)",
file `AwQtF3DrsEYcEqq0wIZSiE`). The wireframes and design drafts settled
structure and behaviour on neutral tokens; the real prototype is built from
the Figma screens. It will later be deployed (GitHub + Vercel), but not yet.

## Decision

1. **Real prototype pages live in `prototype/src/site/`** with
   `layouts/site.njk` and partials in `partials/site/`. No review bars or
   annotations. Wireframes, design drafts and the component gallery stay as
   they are.
2. **Brand values go through tokens, never hard-coded.** Figma variables
   (`Tailwind/blue/600`, `Tailwind/yellow/400`) and raw hex values used in the
   file became `color.brand.*` primitives with semantic names (`primary`,
   `accent`, `on-accent`, `brand-deep`, `brand-subtle`, `brand-muted`,
   `brand-pale`, `accent-subtle`, `accent-line`, `focus-inverse`). Raw-hex
   ones are marked so the designers can turn them into variables. `primary`
   is now Selco blue everywhere, including the gallery.
3. **Assets are downloaded into `prototype/public/site/`** exactly as
   exported from Figma; temporary Figma URLs are never referenced (a test
   checks the build).
4. **Desktop follows the Figma frame to the pixel** (a geometry test at
   1600 px guards it). Breakpoints without a design are adapted and marked
   ASSUMPTION in the partials until mobile and tablet designs arrive.
5. Copy comes from the design; customer data (location, basket) stays
   fictional fixtures.

## Consequences and open points

- **Fonts:** Inter isn't self-hosted yet (needs a dependency or font files);
  Gibson (banner headlines) is licensed – needs Selco's files and licence.
  Both fall back to system fonts.
- **Images:** the exported PNGs total ~12 MB; LCP on simulated mobile is far
  over budget (PR-XCT-01). Needs resized/compressed delivery copies – in
  production Hyvä/Commerce generate responsive images.
- **Deployment** to GitHub/Vercel needs ADR 0012 revised first (private repo,
  protected preview, no indexing).
