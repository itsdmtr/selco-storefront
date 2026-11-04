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
5. **Full-width layout on the Figma grid:** 12 columns, 40 px margins and
   40 px gutters (`container-site` + `grid-site`), fluid up to 1600 px (the
   Figma frame) and centred beyond; bar backgrounds always run full width,
   and the utility bar (account links, VAT switch) and main header bar
   (logo, location, search) keep their content full width at any size (design decision, 04/11/2026; was 1920 px). `?grid` overlays
   the columns. Below 1024 px the grid is an ASSUMPTION (4/8 columns, 16 px).
6. **Hero banners scale as one block** from their 1520 px design width:
   ratios, gaps, inner padding and text-box widths scale; type does not.
   They use 24 px gaps and don't snap to the 12-column grid – kept as drawn
   (confirmed by design, 04/11/2026).
7. Copy comes from the design; customer data (location, basket) stays
   fictional fixtures.
8. **Buttons come from the component library** "Selco – Hyvä UI V2.8"
   (Button 1286:12715): Primary (blue), Secondary (yellow), Tertiary
   (outline), Transparent; sizes S–2XL; leading, trailing and icon-only;
   default, hover, focus, active and disabled. One `.btn` component in
   `css/main.css` (Hyvä naming), with colours and shadows as tokens. The
   earlier drafts' outline `secondary` became `tertiary` and `ghost` became
   `transparent`. Focus is the library's pale halo only, without the site's
   navy outline (design decision, 04/11/2026). Known risk: the halo is
   under 3:1 against white and yellow (WCAG 1.4.11, 2.4.13).

## Consequences and open points

- **Fonts:** Inter isn't self-hosted yet (needs a dependency or font files);
  Gibson (banner headlines) is licensed – needs Selco's files and licence.
  Both fall back to system fonts.
- **Images:** the exported PNGs total ~12 MB; LCP on simulated mobile is far
  over budget (PR-XCT-01). Needs resized/compressed delivery copies – in
  production Hyvä/Commerce generate responsive images.
- **Deployment** to GitHub/Vercel needs ADR 0012 revised first (private repo,
  protected preview, no indexing).
- **Library notes for design:** "Only" and "Only (Round)" icon buttons are
  identical (both round); button colours are raw hex, not Figma variables.
