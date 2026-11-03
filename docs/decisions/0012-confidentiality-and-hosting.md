# 0012 – Confidentiality and repo hosting

- **Status:** Accepted
- **Date:** 03/11/2026

## Context

The RFP pack is confidential to invited bidders (RFP §15).

## Decision

- RFP documents stay in `/Users/dmytro.ivanov/Projects/selco-internal` and are
  referenced by path only. `*.pdf` is gitignored.
- `docs/context.md` holds our own summary; requirement IDs are used for
  traceability, titles are paraphrased.
- The repo is **local only** for now. If a remote is added it must be
  **private**. Nothing from the RFP may go to a public remote.
- No real Selco brand assets, data, prices, branches or customer data.
