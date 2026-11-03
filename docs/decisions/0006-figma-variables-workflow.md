# 0006 – Figma variables import workflow

- **Status:** Proposed
- **Date:** 03/11/2026

## Decision (intended workflow)

1. Designers define primitives and semantic variables in Figma, with modes
   only where we genuinely need them (e.g. light/dark, if ever required).
2. Export via the **Figma MCP server** (`get_variable_defs` on the library
   file) or Figma's native variables export (DTCG JSON).
3. A script (`design-system/build/import-figma.mjs`, to be written when the
   first file arrives) maps Figma collections to our token files, preserving
   our token names. Unknown or renamed variables are reported, never
   silently added.
4. The diff is reviewed in a PR; new tokens need the Principal Product
   Designer's approval (see CLAUDE.md).
5. `pnpm tokens:build && pnpm tokens:check && pnpm test` must pass.

## Open points

- Whether Figma or the repo is the source of truth after import (proposal:
  Figma for values, repo for names and structure).
- Hyvä UI Library Figma file uses styles, not variables – mapping needed if
  we adopt it.
