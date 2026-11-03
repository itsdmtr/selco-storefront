# 0008 – DDEV for local Adobe Commerce

- **Status:** Accepted
- **Date:** 03/11/2026

## Context

Hyvä's docs don't recommend a local environment. Candidates: Warden, DDEV,
markshust/docker-magento.

## Decision

**DDEV** (≥ 1.25):

- Actively released (v1.25.5, 26/10/2026), a built-in `magento2` project
  type, PHP 8.4 and MariaDB 11.4 images, OpenSearch via
  `ddev add-on get ddev/ddev-opensearch`.
- Cross-platform (macOS, Windows/WSL2, Linux), one CLI, good docs – easier
  for a mixed design/engineering team.
- `ddev composer create-project` works in a non-empty directory, so our
  theme files can live in the repo before Magento is installed.

## Alternatives considered

- **Warden** – Magento-focused and Hyvä-sponsored, but the last release was
  14/04/2026 and support for OpenSearch 3 / newer stacks is unconfirmed.
- **docker-magento** – active, but a bespoke Makefile/script surface and
  macOS-centric file-sync setup.
