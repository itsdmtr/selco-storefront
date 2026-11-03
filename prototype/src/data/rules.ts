// Pure business rules – no I/O, unit-tested. In production these live in
// D365 / the integration layer; here they make prototype states realistic.
import type { AvailabilityStatus, MethodCode } from './types';

/** ASSUMPTION: "low" at 5 or fewer available. Confirm with Selco. */
export const LOW_STOCK_THRESHOLD = 5;

export interface StockInput {
  quantity: number;
  status: 'in_stock' | 'low' | 'out_of_stock' | 'unavailable';
}

export interface AvailabilityInput {
  method: MethodCode;
  ranged: boolean;
  /** undefined = no stock record could be retrieved. */
  stock: StockInput | undefined;
  bufferStock: number;
  alwaysAvailableForDelivery: boolean;
  ageRestricted: boolean;
  simulateUnavailable?: boolean;
}

export function evaluateAvailability(input: AvailabilityInput): {
  status: AvailabilityStatus;
  quantity: number | null;
} {
  const { method, ranged, stock } = input;
  if (input.simulateUnavailable) return { status: 'unavailable', quantity: null };
  // PR-FUL-08: restricted items are collection-only.
  if (method === 'delivery' && input.ageRestricted) return { status: 'restricted', quantity: null };
  // PR-LOC-06: not ranged is a known state, distinct from out of stock.
  if (!ranged) return { status: 'not_ranged', quantity: null };
  // PR-XCT-10: missing or failed stock is unknown, never zero.
  if (!stock || stock.status === 'unavailable') return { status: 'unavailable', quantity: null };
  // PR-LOC-18: buffer reduces what customers can buy; at or below → unavailable to buy.
  const available = Math.max(0, stock.quantity - input.bufferStock);
  if (available <= 0) {
    // PR-LOC-10: only for delivery, only when ranged (checked above).
    if (method === 'delivery' && input.alwaysAvailableForDelivery) {
      return { status: 'always_available', quantity: null };
    }
    return { status: 'out_of_stock', quantity: 0 };
  }
  return { status: available <= LOW_STOCK_THRESHOLD ? 'low' : 'in_stock', quantity: available };
}

export const BUYABLE: ReadonlySet<AvailabilityStatus> = new Set([
  'in_stock',
  'low',
  'always_available',
]);

export interface PriceCandidates {
  standard: { exVat: number; vatRate: number } | undefined;
  branch?: { exVat: number; label: string | null } | undefined;
  account?: { exVat: number } | undefined;
}

/** PR-PRC-03: best price across mechanisms. Unknown standard price → unavailable. */
export function bestPrice(c: PriceCandidates):
  | { status: 'unavailable' }
  | {
      status: 'available';
      exVat: number;
      vatRate: number;
      standardExVat: number;
      reason: string | null;
    } {
  if (!c.standard) return { status: 'unavailable' };
  const options: { exVat: number; reason: string | null }[] = [
    { exVat: c.standard.exVat, reason: null },
  ];
  if (c.branch) options.push({ exVat: c.branch.exVat, reason: c.branch.label ?? 'Branch price' });
  if (c.account) options.push({ exVat: c.account.exVat, reason: 'Your trade account price' });
  const best = options.reduce((a, b) => (b.exVat < a.exVat ? b : a));
  return {
    status: 'available',
    exVat: best.exVat,
    vatRate: c.standard.vatRate,
    standardExVat: c.standard.exVat,
    reason: best.exVat < c.standard.exVat ? best.reason : null,
  };
}

/** Great-circle distance in km, for nearest-branch lookup. */
export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
