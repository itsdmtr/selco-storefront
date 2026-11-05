# 0013 – Listing card and add flow

- **Status:** Superseded in part by the final design (05/11/2026) – see below
- **Date:** 04/11/2026
- **PRD / BRD:** PR-NAV-02, PR-FUL-02, PR-PRC-06, PR-LOC-05/06/14, PR-CHK-01, PR-XCT-10; BR-03, BR-05

## Context

PR-NAV-02 asks for adding from the listing with separate Collect and Deliver
actions, and notes that fitting two actions (and possibly two prices, PR-PRC-06)
into a phone card is for the partner to propose. We built three options from
the real components and measured them at 360 px
(`prototype/src/design/product-card.html`):

| Option                       | Per product at 360 px | Per 640 px screen | Taps to add 10 to collect |
| ---------------------------- | --------------------- | ----------------- | ------------------------- |
| A – everything on the card   | ~620 px               | ~1                | 1 + typing                |
| B – compact tile, Add, sheet | ~390 px per row of 2  | 3+                | 2 + typing                |
| C – list row, direct actions | ~390 px               | ~1.5              | 1 + typing                |

## Decision (proposed)

1. **Grid of compact tiles (B) by default** at every width: 2 columns on
   phones, 3 from 768 px, 4 from 1536 px. The tile shows the customer's price
   (or one per method when branches differ) and availability for both methods
   in words. One **Add** opens a method sheet (`partials/add-sheet.njk`) where
   Collect and Deliver are separate choices, each with branch, stock and price,
   and quantity is capped at that method's stock. A method that can't supply is
   disabled with the reason.
2. **List view (C)** as a toggle beside Sort, remembered per device, with
   quantity and direct Collect and Deliver buttons. Aimed at trade repeat
   buying.
3. **Option A's layout moves to the PDP buy box.**
4. Tiles never offer Add when the price is unknown, or when stock is unknown
   and no method is known to be able to supply (ADR 0010). Not-ranged and
   out-of-stock-everywhere route to the stock finder instead.

## Consequences

- One extra tap on the grid path. To be validated in discovery: B vs C with
  trade and DIY customers (taps to add, scroll depth, errors).
- **Needs Selco's agreement** that separate actions inside the sheet satisfy
  PR-NAV-02's "separate collection and delivery add actions".
- Hyvä: tile = `Magento_Catalog::product/list/item.phtml` (grid mode), row =
  the same template in list mode; the sheet is one `<dialog>` per page filled
  from the tile's data, so it adds no per-product markup.
- Measurements are layout-only (neutral tokens); rerun after visual design.

## Update – final design (05/11/2026)

The final design (Figma "Selco – E-com Platform (Web)", 1.1_Homepage,
"Product Item") puts the quantity and both Deliver and Collect buttons on the
card, in the Selco visual design – option A's approach. It replaces option B
(tile + Add + method sheet) wherever products appear as cards: homepage, the
listing grid, related products on the PDP and recommendations in the basket
(`partials/site/product-item.njk`). Deliver and Collect add straight to the
basket with the card's quantity. The list view keeps option C. The method
sheet (`add-sheet.njk`) is no longer opened from any card. Open point: the
phone layout of the final card (one product per screen, as measured for
option A) needs the mobile design.
