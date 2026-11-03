# 0004 – Platform version targets

- **Status:** Accepted
- **Date:** 03/11/2026
- **PRD / BRD:** PR-XCT-06

## Decision

Adobe Commerce **2.4.8-p5**, PHP **8.4**, MariaDB **11.4**, OpenSearch **3**,
Hyvä Theme **1.5.3**, Tailwind **4.3.x**, Alpine **3.14.3 (CSP)**, Node **22
LTS**. Full table with sources in [tech-stack.md](../tech-stack.md).

## Context and consequences

- 2.4.9 is the newest Adobe Commerce release but requires PHP 8.5, which Hyvä
  Theme 1.5.3 does not list (8.1–8.4). Revisit when Hyvä adds PHP 8.5.
- Hyvä Checkout 3.x supports 2.4.6–2.4.9 and PHP 8.2–8.5, so 2.4.8-p5 suits it.
- PR-XCT-06 requires currency with supported security releases: re-check
  before mobilisation and at each Adobe patch release.
