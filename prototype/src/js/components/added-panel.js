// "Added to basket" panel (partials/site/basket-panels.njk). CSP-safe: the
// template binds only to plain properties. Opens on 'basket-added'
// ({ line, qty, item }) from product cards, the product page and its own
// "Also bought with this product" cards.
import { add, getLines } from '../basket-store.js';
import { basis, money, summary, vatMode, viewLine, whereText } from '../basket-view.js';
import { sidePanel } from './side-panel.js';

const RECS = 6;

/** Every product the panel can suggest (vite.config.js productPool), read once. */
let pool = null;
function products() {
  if (!pool) {
    try {
      pool = JSON.parse(document.getElementById('product-pool')?.textContent ?? '[]');
    } catch {
      pool = [];
    }
  }
  return pool;
}

const canBuy = (p) => p.collection.can || p.delivery.can;

document.addEventListener('alpine:init', () => {
  window.Alpine.data('initAddedPanel', () => ({
    ...sidePanel,
    title: 'Added to basket',
    line: viewLine({ id: '', name: '', qty: 0, exVat: null, uom: '', stock: null }),
    isCollect: false,
    isDeliver: false,
    whereText: '',
    basisText: '',
    sum: { countText: '', itemsText: '', hasDelivery: false, thresholdText: '', thresholdBar: '' },
    recs: [],
    hasRecs: false,
    // Not bound
    rules: null,
    method: 'delivery',
    item: null,

    init() {
      this.rules = JSON.parse(this.$el.dataset.rules);
    },

    show(event) {
      const { line, item } = event.detail;
      this.item = item;
      this.method = line.method;
      this.paint(line);
      this.recs = this.suggest(item);
      this.hasRecs = this.recs.length > 0;
      if (!this.$refs.dialog.open) {
        this.openPanel();
        return;
      }
      // Added from the panel itself: back to the top, and keep focus in the
      // panel (the card that was clicked leaves the suggestions).
      this.$el.querySelector('[data-added-body]').scrollTop = 0;
      this.$nextTick(() => {
        if (!this.$refs.dialog.contains(document.activeElement)) this.$refs.closeButton.focus();
      });
    },

    paint(line) {
      const mode = vatMode();
      const collect = line.method === 'collection';
      this.title = collect ? 'Added to basket for collection' : 'Added to basket for delivery';
      this.isCollect = collect;
      this.isDeliver = !collect;
      this.whereText = whereText(line.method, this.rules);
      this.line = viewLine(line, mode);
      this.basisText = basis(mode);
      this.sum = summary(getLines(), this.rules, mode);
    },

    // Same category first, then the rest; never what's already in the basket.
    suggest(item) {
      const inBasket = new Set(getLines().map((l) => l.productId));
      const others = products().filter(
        (p) => p.productId !== item.productId && !inBasket.has(p.productId) && canBuy(p) && p.img,
      );
      const same = others.filter((p) => item.category && p.category === item.category);
      const rest = others.filter((p) => !same.includes(p));
      const mode = vatMode();
      return [...same, ...rest].slice(0, RECS).map((p) => {
        const method = p[this.method].can
          ? this.method
          : this.method === 'collection'
            ? 'delivery'
            : 'collection';
        return {
          productId: p.productId,
          name: p.name,
          href: p.href,
          img: p.img,
          priceText: money(p[method].exVat, mode),
          addText: method === 'collection' ? 'Add to collect' : 'Add to deliver',
          addLabel: `Add ${p.name} for ${method}`,
        };
      });
    },

    // An "Also bought" card: one more in, with the panel's method where it can.
    addRec(event) {
      const item = products().find((p) => p.productId === event.currentTarget.dataset.id);
      if (!item) return;
      const method = item[this.method].can
        ? this.method
        : this.method === 'collection'
          ? 'delivery'
          : 'collection';
      const line = add(item, method, 1);
      window.dispatchEvent(new CustomEvent('basket-added', { detail: { line, qty: 1, item } }));
    },
  }));
});
