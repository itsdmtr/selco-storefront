// The customer's basket, kept on this device (PROTOTYPE – in production it's
// the Adobe Commerce quote). Starts empty; product cards, the product page
// and the "Added to basket" panel add to it. A hard refresh empties it
// (js/reset.js clears every "selco-" key).
//
// Lines use the basket rules' shape (lib/basket.ts BasketLine) plus what the
// pages show: productId, img, href. One line per product, option and method.
// Every change announces 'basket-change' with { lines, count }.
export const KEY = 'selco-basket';

function readLines() {
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return []; // storage blocked or corrupt – an empty basket
  }
}

let lines = readLines();

function save() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // storage blocked – the basket lasts for this page only
  }
  window.dispatchEvent(new CustomEvent('basket-change', { detail: snapshot() }));
}

/** Items in the basket – the sum of quantities, as the header badge shows. */
export function count(list = lines) {
  return list.reduce((n, l) => n + l.qty, 0);
}

export function snapshot() {
  return { lines: getLines(), count: count() };
}

export function getLines() {
  return lines.map((l) => ({ ...l, other: { ...l.other } }));
}

/** Replace every line (the basket page writes back after its edits). */
export function setLines(next) {
  lines = next.map((l) => ({ ...l, other: { ...l.other } }));
  save();
}

/**
 * Add qty of a product for a method. item = a card's basket details (see
 * basketItem in vite.config.js), optionally overridden for a product-page
 * option: { optionKey, name, uom, exVat, stock }.
 * Returns the line as it now is.
 */
export function add(item, method, qty, override = {}) {
  const other = method === 'collection' ? 'delivery' : 'collection';
  const optionKey = override.optionKey ?? '';
  // Same product, option and method – even if the line was moved there from
  // the other method on the basket page (its id keeps the old method).
  const existing = lines.find(
    (l) =>
      l.productId === item.productId && (l.optionKey ?? '') === optionKey && l.method === method,
  );
  let id = [item.productId, optionKey, method].filter(Boolean).join('-');
  if (!existing && lines.some((l) => l.id === id)) id = `${id}-${Date.now()}`;
  if (existing) {
    existing.qty += qty;
  } else {
    const otherCan = item[other]?.can;
    lines.push({
      id,
      productId: item.productId,
      optionKey,
      sku: item.sku,
      name: override.name ?? item.name,
      img: item.img,
      href: item.href,
      uom: override.uom ?? item.uom ?? 'each',
      method,
      qty,
      exVat: override.exVat ?? item[method].exVat,
      stock: override.stock !== undefined ? override.stock : item[method].stock,
      other: {
        exVat: override.otherExVat ?? item[other]?.exVat ?? null,
        stock:
          override.otherStock !== undefined ? override.otherStock : (item[other]?.stock ?? null),
        ...(otherCan
          ? {}
          : {
              blockedReason:
                other === 'delivery'
                  ? 'Not available for delivery.'
                  : 'Not available for collection.',
            }),
      },
    });
  }
  save();
  return { ...(existing ?? lines.find((l) => l.id === id)) };
}

export function setQty(id, qty) {
  const line = lines.find((l) => l.id === id);
  if (!line) return;
  line.qty = Math.max(1, qty);
  save();
}

export function remove(id) {
  lines = lines.filter((l) => l.id !== id);
  save();
}

export function clear() {
  lines = [];
  save();
}

// Another tab changed the basket: follow it.
window.addEventListener('storage', (event) => {
  if (event.key !== KEY) return;
  lines = readLines();
  window.dispatchEvent(new CustomEvent('basket-change', { detail: snapshot() }));
});
