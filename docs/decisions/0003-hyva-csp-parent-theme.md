# 0003 – `Hyva/default-csp` parent theme and CSP-safe Alpine

- **Status:** Accepted
- **Date:** 03/11/2026
- **PRD / BRD:** PR-XCT-06, PR-XCT-07, BR-19

## Context

Hyvä ships two parents: `Hyva/default` and `Hyva/default-csp` (since 1.3.11).
The CSP variant uses Alpine's CSP build, which forbids inline expressions,
inline assignments, method arguments, `x-model` and `x-html`. PCI-DSS 4.0
expects a strict CSP on payment pages. CSP-style code also runs under the
standard build. Source: https://docs.hyva.io/hyva-themes/writing-code/csp/alpine-csp.html

## Decision

- Child theme `Selco/default` inherits **`Hyva/default-csp`**.
- All Alpine in Layer A uses `@alpinejs/csp` **3.14.3** (the version Hyvä
  1.5.3 bundles), with components registered via `Alpine.data()`.
- No `x-model`, no inline expressions/assignments, no `x-html`.

## Consequences

- Slightly more verbose components; they port to either parent unchanged.
- Third-party Hyvä modules must be CSP-compatible. **Risk:** the Hyvä
  Checkout Adyen module is not listed as CSP-compatible
  (https://docs.hyva.io/hyva-checkout/integrations/available-payment-methods.html).
  To be resolved with Hyvä/Adyen before checkout build.

## Alternatives considered

- `Hyva/default` – fewer constraints now, a costly migration later.
