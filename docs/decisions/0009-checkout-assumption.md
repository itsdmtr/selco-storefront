# 0009 – Assume Hyvä Checkout 3.x

- **Status:** Proposed (pending licence and Selco's view)
- **Date:** 03/11/2026
- **PRD / BRD:** PR-CHK-01–09, PR-XCT-07, BC-01, BC-02

## Context

The RFP says "Checkout is the pricing basis"; the PRD prefers Hyvä and says
checkout is "to be considered". Hyvä Checkout 3.0.1 (Magewire 3) supports
Adobe Commerce 2.4.6–2.4.9 and strict CSP, and supports guest and logged-in
flows (BC-01). It is a commercial product.

## Decision

Design and prototype checkout assuming Hyvä Checkout 3.x step model.

## Risks / to resolve

- Adyen integration (`magento2-hyva-checkout-adyen-payment-v2`) isn't listed
  as CSP-compatible.
- Licence cost to be included in commercials (RFP §11.2).
