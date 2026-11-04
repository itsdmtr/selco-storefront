// Basket rules for the design prototype (ADR 0015, proposed). Pure functions,
// whole pence throughout. In production these numbers come from Adobe
// Commerce / D365; the UI only displays them. Here they let the design be
// exercised with consistent figures.
import { addVat, VAT_STANDARD } from './vat';

export type Method = 'collection' | 'delivery';

export interface OtherMethod {
  /** Unit price ex. VAT for the other method; null = unknown. */
  exVat: number | null;
  /** Units available by the other method; null = no limit. */
  stock: number | null;
  /** Why the line can't move, in words (restricted, not ranged, out of stock). */
  blockedReason?: string;
}

export interface BasketLine {
  id: string;
  sku: string;
  name: string;
  uom: string;
  method: Method;
  qty: number;
  /** Unit price ex. VAT after promotions; null = couldn't be retrieved (PR-XCT-10). */
  exVat: number | null;
  /** Unit price before the promotion, ex. VAT (PR-PRC-10). */
  wasExVat?: number;
  promotion?: string;
  /** Price before sign-in, when signing in changed it (PR-PRC-12). */
  changedFromExVat?: number;
  /** Units available for this method; null = no limit (always available). */
  stock: number | null;
  /** Shown on the line, e.g. "Only 6 available, so we reduced this from 10." */
  notice?: string;
  restricted?: boolean;
  other: OtherMethod;
}

export interface DeliveryOption {
  id: string;
  label: string;
  detail: string;
  chargeExVat: number;
}

export interface BasketTotals {
  collectionExVat: number;
  deliveryItemsExVat: number;
  deliveryChargeExVat: number;
  freeDelivery: boolean;
  /** Ex. VAT still to spend on delivery items for free delivery; 0 when qualified. */
  freeDeliveryRemainingExVat: number;
  savingsExVat: number;
  subtotalExVat: number;
  vat: number;
  totalIncVat: number;
  lineCount: number;
  /** Why checkout can't start yet, or null. */
  blocked: null | 'empty' | 'price' | 'stock';
}

const p = (pounds: number) => Math.round(pounds * 100);
const pounds = (pence: number) => pence / 100;

/** Line total ex. VAT, or null when the price is unknown. */
export function lineExVat(line: BasketLine): number | null {
  return line.exVat === null ? null : pounds(p(line.exVat) * line.qty);
}

/** Line total inc. VAT, VAT rounded per unit (same rule as addVat – ASSUMPTION, see vat.ts). */
export function lineIncVat(line: BasketLine, rate = VAT_STANDARD): number | null {
  return line.exVat === null ? null : pounds(p(addVat(line.exVat, rate)) * line.qty);
}

export function isOverStock(line: BasketLine): boolean {
  return line.stock !== null && line.qty > line.stock;
}

export function totals(
  lines: BasketLine[],
  option: DeliveryOption | undefined,
  freeDeliveryThresholdExVat: number,
  rate = VAT_STANDARD,
): BasketTotals {
  let collection = 0;
  let deliveryItems = 0;
  let savings = 0;
  let incItems = 0;
  for (const l of lines) {
    if (l.exVat === null) continue;
    const ex = p(l.exVat) * l.qty;
    if (l.method === 'collection') collection += ex;
    else deliveryItems += ex;
    incItems += p(addVat(l.exVat, rate)) * l.qty;
    if (l.wasExVat && l.wasExVat > l.exVat) savings += (p(l.wasExVat) - p(l.exVat)) * l.qty;
  }

  // PR-FUL-10: the threshold is measured on delivery items only.
  const hasDelivery = lines.some((l) => l.method === 'delivery');
  const threshold = p(freeDeliveryThresholdExVat);
  const freeDelivery = hasDelivery && deliveryItems >= threshold;
  const charge = hasDelivery && !freeDelivery && option ? p(option.chargeExVat) : 0;

  const subtotal = collection + deliveryItems + charge;
  const total = incItems + p(addVat(pounds(charge), rate));

  let blocked: BasketTotals['blocked'] = null;
  if (lines.length === 0) blocked = 'empty';
  else if (lines.some((l) => l.exVat === null)) blocked = 'price';
  else if (lines.some(isOverStock)) blocked = 'stock';

  return {
    collectionExVat: pounds(collection),
    deliveryItemsExVat: pounds(deliveryItems),
    deliveryChargeExVat: pounds(charge),
    freeDelivery,
    freeDeliveryRemainingExVat: hasDelivery ? pounds(Math.max(0, threshold - deliveryItems)) : 0,
    savingsExVat: pounds(savings),
    subtotalExVat: pounds(subtotal),
    vat: pounds(total - subtotal),
    totalIncVat: pounds(total),
    lineCount: lines.length,
    blocked,
  };
}

export const otherMethod = (m: Method): Method => (m === 'collection' ? 'delivery' : 'collection');

export type MoveResult =
  { ok: true; lines: BasketLine[]; movedId: string } | { ok: false; reason: string };

/**
 * Move a line to the other fulfilment method (PR-FUL-06). Price and stock are
 * swapped for the other method's; if the product is already there, the
 * quantities merge into that line (PR-FUL-04 keeps at most one line per method).
 */
export function moveLine(lines: BasketLine[], id: string): MoveResult {
  const line = lines.find((l) => l.id === id);
  if (!line) return { ok: false, reason: 'Line not found.' };
  if (line.other.blockedReason) return { ok: false, reason: line.other.blockedReason };

  const target = otherMethod(line.method);
  const existing = lines.find((l) => l.sku === line.sku && l.method === target);
  if (existing) {
    const merged = { ...existing, qty: existing.qty + line.qty };
    return {
      ok: true,
      movedId: existing.id,
      lines: lines.filter((l) => l.id !== id).map((l) => (l.id === existing.id ? merged : l)),
    };
  }

  const moved: BasketLine = {
    ...line,
    method: target,
    exVat: line.other.exVat,
    stock: line.other.stock,
    wasExVat: undefined,
    promotion: undefined,
    changedFromExVat: undefined,
    notice: undefined,
    other: { exVat: line.exVat, stock: line.stock },
  };
  return { ok: true, movedId: id, lines: lines.map((l) => (l.id === id ? moved : l)) };
}
