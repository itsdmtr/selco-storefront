# 0002 – Supabase is prototype data only

- **Status:** Accepted
- **Date:** 03/11/2026
- **PRD / BRD:** PR-LOC-05–09, PR-PRC-01–06, PR-FUL-03/04, PR-XCT-10; RFP §4.3

## Context

Designs must be tested against realistic states (account vs list price, stock
per branch, not ranged, unavailable data). Adobe Commerce supports only MySQL,
MariaDB and AWS Aurora (MySQL) – not PostgreSQL – and in the target solution
D365 remains the source of price, promotions, range, stock, orders and
invoices (RFP §4.3). Checked:
https://experienceleague.adobe.com/en/docs/commerce-operations/installation-guide/system-requirements

## Decision

Use Supabase (Postgres) **only** as the data layer for Layer A:

- Local first (`supabase start`, Docker). A hosted project needs explicit
  approval and must be in **eu-west-2 (London)** for UK GDPR.
- Schema is shaped around PRD epics (branches, range, stock per method,
  account prices, basket lines with a fulfilment method), not Magento's EAV.
- Changes only through SQL migrations in `supabase/migrations/`.
- Row Level Security on every table; personas: anonymous visitor, DIY
  customer, trade account user.
- Seed data is obviously fictional. No real Selco data, prices, branches,
  customers or personal data.
- Components never query tables directly. `prototype/src/data/` exposes
  functions whose return shapes follow Adobe Commerce GraphQL
  (`price_range`, `stock_status`, `items[]`) plus explicit `selco_*`
  extensions for branch availability and data status. This module is the seam
  where Adobe Commerce GraphQL / D365 adapters replace Supabase later.
- Failures (price/stock unavailable, slow responses) are simulated in the data
  module, not in components.

## Consequences

- Supabase can never replace the Adobe Commerce database or D365.
- Schema here is not a specification for integration – the integration
  workstream (N01–N14) decides real data flows.

## Alternatives considered

- Hard-coded JSON fixtures – no auth/RLS personas, no realistic querying.
- Running Adobe Commerce sample data – needs licences/keys, Luma-shaped data,
  no trade pricing model.
