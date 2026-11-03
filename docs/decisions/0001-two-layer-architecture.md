# 0001 – Two layers, one design system

- **Status:** Accepted
- **Date:** 03/11/2026
- **PRD / BRD:** RFP §6 (design system), §6.1 ("component library stays aligned with delivered code"), PR-XCT-01, PR-XCT-04

## Context

Design concepts need to become working, testable front-end code quickly, long
before an Adobe Commerce environment and licences exist. Selco prefers Hyvä on
Adobe Commerce, and the design system must be owned by Selco and stay aligned
with delivered code.

## Decision

- **Layer A – `prototype/`:** Magento-free HTML + Tailwind + Alpine (Hyvä's
  versions and CSP conventions), one partial per component, fed by Supabase
  through a single data-access module.
- **Layer B – `magento/`:** Adobe Commerce + Hyvä child theme `Selco/default`
  in DDEV.
- **Shared – `design-system/`:** DTCG tokens are the single source of truth;
  one build produces CSS custom properties and a Tailwind v4 `@theme` file
  consumed by both layers.

Components are authored in Layer A so they port into `.phtml` with markup and
classes unchanged; only the data binding is rewritten (PHP View Models /
GraphQL instead of the data-access module).

## Consequences

- Fast iteration without Magento; same CSS and JS rules in both layers.
- Layer A is not the production front end – it never talks to D365 or Adobe
  Commerce.
- Discipline needed: no prototype-only tricks (no SPA routing, no `x-model`).

## Alternatives considered

- Build directly in Hyvä from day one – blocked on licences/keys and slow
  iteration for design.
- A React/Vue prototype – would not port to `.phtml` and Alpine.
