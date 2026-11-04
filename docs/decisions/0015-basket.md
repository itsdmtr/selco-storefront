# 0015 – Basket

- **Status:** Proposed
- **Date:** 04/11/2026
- **PRD / BRD:** PR-FUL-03/04/05/06/07/08/10, PR-LOC-08, PR-LOC-13, PR-PRC-10, PR-PRC-12, PR-CHK-02, PR-CHK-04, PR-XCT-10; BR-01, BR-03

## Context

Fulfilment is a property of the basket line (PR-FUL-03), so the basket is
where mixed orders become visible and where price, stock and delivery charges
must add up. Design: `prototype/src/design/basket.html`, with a review switch
for five scenarios (guest DIY, signed-in trade, price unavailable, stock
changed, empty). Figures come from `prototype/src/lib/basket.ts` (unit tested)
so every number on the page agrees.

## Decision (proposed)

1. **Two groups, Collect and Deliver**, each headed by its branch or postcode
   with a Change link, its own lines and subtotal. The same product can appear
   in both (PR-FUL-04).
2. **Move per line** ("Deliver instead" / "Collect instead") re-prices and
   re-checks stock for the other method and merges into an existing line for
   that product. Where a move isn't possible the line says why (restricted,
   out of stock) instead of offering it (PR-FUL-06, PR-FUL-08).
3. **Delivery options with their charge shown before choosing**, and a
   free-delivery threshold that **states it counts delivery items only**
   (PR-FUL-07, PR-FUL-10).
4. **Promotions on the line they apply to**, with the saving; signing in
   marks changed prices and states the total change once (PR-PRC-10, PR-PRC-12).
5. **Checkout is paused, with the reason**, when any price is unknown or any
   quantity is above stock. Unknown-price lines stay visible, are left out of
   the total, and can be retried (PR-XCT-10, PR-LOC-08).
6. **Summary in the display basis**: DIY sees inc. VAT with "Includes VAT
   of"; trade sees subtotal ex. VAT, VAT and total.
7. **Remove has Undo** (focus moves to Undo); moves and restores announce the
   result and move focus to the affected line.
8. **Phones** get a sticky total and Checkout bar until the summary is reached.

## Consequences

- Hyvä: `Magento_Checkout::cart.phtml` with a Selco grouping View Model;
  totals are Commerce's, not recomputed client-side. `lib/basket.ts` exists
  only so the prototype's numbers are coherent.
- Open: delivery option names and charges, threshold value and whether it is
  ex. or inc. VAT for DIY, VAT rounding (ADR 0010 assumption), Save for later
  versus project lists.
