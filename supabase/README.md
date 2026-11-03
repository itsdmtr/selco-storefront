# Supabase – prototype data (Layer A only)

Not a production database. Adobe Commerce runs on MySQL/MariaDB and D365 is
the system of record ([ADR 0002](../docs/decisions/0002-supabase-prototype-data.md)).

```bash
pnpm db:start     # local stack (Docker); ports 55321–55329
pnpm db:status    # URLs and the publishable key for prototype/.env.local
pnpm db:reset     # re-apply migrations + seed
pnpm db:types     # regenerate prototype/src/data/database.types.ts
pnpm db:stop
```

Studio: http://127.0.0.1:55323 · API: http://127.0.0.1:55321 ·
read-only MCP: http://127.0.0.1:55321/mcp?read_only=true

## Schema (by PRD epic)

| Table                                                           | Serves                                                         |
| --------------------------------------------------------------- | -------------------------------------------------------------- |
| `branches`, `postcode_districts`, `delivery_coverage`           | PR-LOC-02/12/19/20, PR-CHK-06                                  |
| `categories`, `products`, `branch_range`                        | PR-NAV-01, PR-LOC-05–07/10/18, PR-FUL-08, PR-PRC-09, PR-PDP-02 |
| `prices`, `account_prices`                                      | PR-PRC-01–06/11                                                |
| `stock` (per branch **and** method; status incl. `unavailable`) | PR-LOC-08/09, PR-XCT-10                                        |
| `fulfilment_methods` (lookup, not a boolean)                    | PR-FUL-11                                                      |
| `trade_accounts`, `customers`                                   | PR-LOC-17, PR-PRC-01/05                                        |
| `project_lists`, `baskets`, `basket_lines` (method per line)    | PR-FUL-03/04                                                   |
| `orders`, `order_lines` (one reference, mixed lines, channel)   | PR-FUL-09, PR-ACC-01                                           |

RLS is on for every table. Catalogue tables are read-only for everyone.
Customer data is visible only to its owner, and account prices only to that
trade account. No client role can write catalogue data.

## Personas (fictional, local only)

| Persona            | Email                        | Sees                                        |
| ------------------ | ---------------------------- | ------------------------------------------- |
| Logged-out visitor | –                            | standard and branch prices, stock           |
| DIY homeowner      | `diy.homeowner@example.test` | + own basket/lists/orders, inc. VAT first   |
| Trade builder      | `trade.builder@example.test` | + account TEST-000123 prices, ex. VAT first |

The shared test password is in `seed.sql` and `prototype/.env.example`.

## Demo states in the seed

The `ZY` postcode area doesn't exist: the format is valid, the data obviously
fake.

- **ZY1:** collect from Northgate, delivery from Riverside. The branches
  differ, so there are two prices for TST-10001 (PR-PRC-06).
- **ZY9:** not delivered to (PR-LOC-20).
- **TST-10002:** delivery out of stock, so it's collection only.
- **TST-10003:** not ranged at Northgate or Riverside (PR-LOC-06).
- **TST-10004:** age-restricted, collection only (PR-FUL-08).
- **TST-10005:** stock feed failed at Eastfield (PR-XCT-10).
- **TST-10007:** out of stock but Always Available for Delivery (PR-LOC-10).
- **TST-10008:** 4 in stock with a buffer of 5, so it shows as out of stock
  (PR-LOC-18).
- **TST-10009:** low stock at Northgate.

Simulate failures with `VITE_SIMULATE` or `?simulate=price-unavailable,stock-unavailable,slow`.
