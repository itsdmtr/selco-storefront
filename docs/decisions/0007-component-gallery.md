# 0007 – Vite + Nunjucks gallery, not Storybook

- **Status:** Accepted
- **Date:** 03/11/2026

## Context

Components must port into Hyvä `.phtml` templates with minimal rework. Hyvä
is server-rendered HTML + Alpine; there is no JS component framework.

## Decision

A Vite multi-page site. Each component is a Nunjucks partial/macro in
`prototype/src/partials/`, mirroring a Hyvä template boundary. Each gallery
page renders every state of one component. A tiny in-repo Vite plugin renders
Nunjucks at dev and build time; the output is plain static HTML.

## Consequences

- Output is the same kind of artefact Hyvä renders: HTML + Tailwind classes +
  CSP-safe Alpine. Porting = translate Nunjucks syntax to PHP.
- No Storybook add-ons (controls, docs). States are explicit on the page,
  which also makes axe and visual testing straightforward.

## Alternatives considered

- Storybook (HTML framework) – adds a React-based shell, its own bundling and
  iframe model; Alpine CSP components need extra glue; little benefit for
  static HTML partials.
- Plain HTML copies – duplication across states.

## Note – data demo

`data-demo.html` renders cards client-side from the data-access module
(Alpine `x-for`), because the prototype has no server. It's a rendition of
`partials/product-card.njk` for exercising data states. The partial is the
canonical markup to port to Hyvä, which renders server-side.
