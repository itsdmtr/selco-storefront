// VAT helpers. Prices are held ex. VAT (as D365 does for trade) and VAT is
// calculated in whole pence to avoid floating-point drift.
// ASSUMPTION: per-unit rounding (half up) – confirm Selco's rule with D365.
export const VAT_STANDARD = 0.2;

export type VatMode = 'ex' | 'inc';

const toPence = (pounds: number) => Math.round(pounds * 100);
const toPounds = (pence: number) => pence / 100;

export function addVat(exVat: number, rate = VAT_STANDARD): number {
  return toPounds(Math.round(toPence(exVat) * (1 + rate)));
}

export function removeVat(incVat: number, rate = VAT_STANDARD): number {
  return toPounds(Math.round(toPence(incVat) / (1 + rate)));
}

export interface PriceDisplay {
  /** Price shown large. */
  primary: number;
  primaryLabel: 'ex. VAT' | 'inc. VAT';
  /** The other basis, shown smaller (parity PS-GLB-10). */
  secondary: number;
  secondaryLabel: 'ex. VAT' | 'inc. VAT';
}

/**
 * Trade customers see ex. VAT first; consumers see inc. VAT first. Both are
 * always available (parity PS-GLB-10).
 */
export function priceDisplay(exVat: number, mode: VatMode, rate = VAT_STANDARD): PriceDisplay {
  const inc = addVat(exVat, rate);
  return mode === 'ex'
    ? { primary: exVat, primaryLabel: 'ex. VAT', secondary: inc, secondaryLabel: 'inc. VAT' }
    : { primary: inc, primaryLabel: 'inc. VAT', secondary: exVat, secondaryLabel: 'ex. VAT' };
}
