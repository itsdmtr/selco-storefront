// What the basket's side panels and header say about the basket, as text –
// shared by the "Added to basket" panel, the mini basket and the header
// badge. Figures come from lib/basket.ts so they agree with the basket page.
import { lineExVat, lineIncVat, totals } from '../lib/basket.ts';
import { formatPrice } from '../lib/format.ts';
import { addVat } from '../lib/vat.ts';
import { savedChoice } from './location-store.js';

/** The header's VAT switch: 'inc' or 'ex'. */
export function vatMode() {
  return document.documentElement.dataset.vatMode === 'inc' ? 'inc' : 'ex';
}

export function money(exVat, mode = vatMode()) {
  return formatPrice(mode === 'ex' ? exVat : addVat(exVat));
}

export function basis(mode = vatMode()) {
  return mode === 'ex' ? 'ex. VAT' : 'inc. VAT';
}

/** "Collect from Selco Guildford" / "Delivery to GU1 1LA" – the customer's choice, else the rendered one. */
export function whereText(method, fallback) {
  const choice = savedChoice();
  if (method === 'collection')
    return `Collect from ${choice?.branch ?? fallback.branch ?? 'your branch'}`;
  return `Delivery to ${choice?.postcode ?? fallback.postcode ?? 'your postcode'}`;
}

export function items(n) {
  return `${n} ${n === 1 ? 'item' : 'items'}`;
}

/** One line, as the panels show it. */
export function viewLine(l, mode = vatMode()) {
  const total = mode === 'ex' ? lineExVat(l) : lineIncVat(l);
  return {
    id: l.id,
    name: l.name,
    href: l.href ?? '/site/listing.html',
    img: l.img ?? '',
    hasImg: Boolean(l.img),
    noImg: !l.img,
    qty: l.qty,
    qtyText: `Qty ${l.qty}`,
    unitText: l.exVat === null ? '' : `${money(l.exVat, mode)} ${basis(mode)} / ${l.uom}`,
    totalText: total === null ? 'Price unavailable' : formatPrice(total),
    atMin: l.qty <= 1,
    atMax: l.stock !== null && l.qty >= l.stock,
  };
}

/** Totals and the free-delivery nudge (PR-FUL-10: measured on delivery items only). */
export function summary(lines, rules, mode = vatMode()) {
  const t = totals(lines, rules.options[0], rules.thresholdExVat);
  const n = lines.reduce((a, l) => a + l.qty, 0);
  const hasDelivery = lines.some((l) => l.method === 'delivery');
  const pct = Math.min(100, Math.round((t.deliveryItemsExVat / rules.thresholdExVat) * 100));
  const itemsInc = lines.reduce(
    (a, l) => a + Math.round((mode === 'ex' ? lineExVat(l) : lineIncVat(l)) * 100 || 0),
    0,
  );
  return {
    count: n,
    countText: items(n),
    itemsText: formatPrice(itemsInc / 100),
    itemsLabel: mode === 'ex' ? 'Items ex. VAT' : 'Items inc. VAT',
    subtotalText: formatPrice(t.subtotalExVat),
    vatText: formatPrice(t.vat),
    totalText: formatPrice(t.totalIncVat),
    chargeText: t.deliveryChargeExVat === 0 ? 'Free' : money(t.deliveryChargeExVat, mode),
    hasDelivery,
    freeDelivery: t.freeDelivery,
    thresholdText: t.freeDelivery
      ? 'Your delivery items qualify for free delivery.'
      : `Spend ${formatPrice(t.freeDeliveryRemainingExVat)} ex. VAT more on delivery items for free delivery.`,
    thresholdBar: `width: ${pct}%`,
  };
}
