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
- **Everything runs on localhost for now** (decided 03/11/2026): no git
  remote, no hosted Supabase, no cloud environments or deploys. Local
  services must bind to 127.0.0.1 only. Supabase's Docker containers publish
  on all interfaces by default; set Docker's default bind address to
  127.0.0.1 (Docker Desktop → Settings → Docker Engine → `"ip": "127.0.0.1"`).
- The repo is **local only** for now. If a remote is added it must be
  **private**. Nothing from the RFP may go to a public remote.
- No real Selco brand assets, data, prices, branches or customer data.
