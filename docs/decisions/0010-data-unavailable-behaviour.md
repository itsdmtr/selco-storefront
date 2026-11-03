# 0010 – "Data unavailable" behaviour (PR-XCT-10)

- **Status:** Accepted
- **Date:** 03/11/2026
- **PRD / BRD:** PR-XCT-10, BR-20, PR-PDP-01

## Decision

- Every price and availability value carries a status: `available` or
  `unavailable`. Unavailable is never rendered as zero, "out of stock", or a
  cached/list price.
- UI shows an explicit "temporarily unavailable" message with a retry action
  that re-fetches in place (state resolves without restarting the journey).
- **Add to basket is disabled** when availability for that method is unknown
  (PRD requirement) **or when the price is unknown** (our assumption – the PRD
  only requires the customer to be told; selling at an unknown price is not
  acceptable either). Flagged for confirmation with Selco.
- Stock at or below the buffer presents as unavailable-to-buy, not as zero
  (PR-LOC-18) – this is a _known_ state, distinct from "couldn't retrieve".
- The data module can simulate failures (`VITE_SIMULATE`, `?simulate=`) so
  every state can be designed and tested.
