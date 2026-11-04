# 0014 – Product page buy box

- **Status:** Proposed
- **Date:** 04/11/2026
- **PRD / BRD:** PR-PDP-01, PR-PDP-02, PR-FUL-02, PR-FUL-08, PR-PRC-06, PR-LOC-05/06/08/09/11/16, PR-CHK-01, PR-XCT-04, PR-XCT-10; BR-03, BR-05

## Context

ADR 0013 moves the "everything visible" card layout to the product page,
where Collect and Deliver can sit side by side. The buy box is where the
customer decides how many and how to get it. Design and every state are in
`prototype/src/design/buy-box.html`, in context on `design/product.html`.

## Decision (proposed)

1. **One shared quantity above two equal panels**, Collect and Deliver. Each
   panel shows its branch (changeable), availability in words, unit price,
   line total and its own action labelled with method and quantity
   ("Collect 10").
2. **Equal visual weight** for both methods; we don't steer customers. Revisit
   if research supports remembering a preferred method.
3. **Quantity above one method's stock disables only that method**, states
   the available quantity and links to the stock finder.
4. **Headline price**: one price when both methods match; "From" plus an
   explanation when branches price differently, with each panel showing its own.
5. **Add confirms inside the panel** (polite status, focus stays on the
   button); "View basket" opens the preview on demand. Buttons are not
   disabled while adding, so keyboard focus isn't lost.
6. **No dead buttons without a reason**: age-restricted delivery, not ranged,
   no location and unknown price or stock replace or disable the action with
   an explanation.
7. **Phones get a sticky action bar** once the panels have scrolled past;
   the page adds bottom scroll padding so focused controls aren't hidden
   (WCAG 2.4.11).
8. **Calculator results fill the quantity**, never the basket.

## Consequences

- Hyvä: `Magento_Catalog::product/view/addtocart.phtml` plus a Selco
  fulfilment block and View Model supplying per-method branch, stock and price.
  Two add actions mean the add-to-cart request carries the fulfilment method
  and branch per line (PR-FUL-03).
- Open: lead-time copy and data source, pack versus unit quantities,
  calculator waste rule (10% is an assumption).
