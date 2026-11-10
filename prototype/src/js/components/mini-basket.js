// Header basket button and the mini basket (partials/site/basket-panels.njk).
// CSP-safe. Both read the basket kept on this device (js/basket-store.js).
//   initBasketButton – the header's basket: count badge and total; opens the
//                      mini basket (`mini-basket-open`, PR-CHK-01)
//   initMiniBasket   – the drawer: lines by method, quantity, Remove, totals
import { formatPrice } from '../../lib/format.ts';
import { lineIncVat } from '../../lib/basket.ts';
import { count, getLines, remove, setQty } from '../basket-store.js';
import { items, summary, vatMode, viewLine, whereText } from '../basket-view.js';
import { sidePanel } from './side-panel.js';

/** Total of the basket's items inc. VAT, as the header shows it. */
function headerTotal(lines) {
  const pence = lines.reduce((a, l) => a + Math.round((lineIncVat(l) ?? 0) * 100), 0);
  return formatPrice(pence / 100);
}

document.addEventListener('alpine:init', () => {
  const { Alpine } = window;

  Alpine.data('initBasketButton', () => ({
    count: 0,
    totalText: '£0.00',
    label: 'Basket, 0 items, £0.00',

    init() {
      this.update();
      window.addEventListener('basket-change', () => this.update());
    },

    update() {
      const lines = getLines();
      this.count = count(lines);
      this.totalText = headerTotal(lines);
      this.label = `Basket, ${items(this.count)}, ${this.totalText}`;
    },

    open() {
      window.dispatchEvent(new CustomEvent('mini-basket-open'));
    },
  }));

  Alpine.data('initMiniBasket', () => ({
    ...sidePanel,
    collectLines: [],
    deliverLines: [],
    hasCollect: false,
    hasDeliver: false,
    hasLines: false,
    isEmpty: true,
    collectWhere: '',
    deliverWhere: '',
    announceText: '',
    sum: summary([], { thresholdExVat: 1, options: [{ chargeExVat: 0 }] }),
    rules: null,

    init() {
      this.rules = JSON.parse(this.$el.dataset.rules);
      this.render();
    },

    show() {
      this.render();
      this.openPanel();
    },

    render() {
      const mode = vatMode();
      const lines = getLines();
      const collect = lines.filter((l) => l.method === 'collection');
      const deliver = lines.filter((l) => l.method === 'delivery');
      this.collectLines = collect.map((l) => viewLine(l, mode));
      this.deliverLines = deliver.map((l) => viewLine(l, mode));
      this.hasCollect = collect.length > 0;
      this.hasDeliver = deliver.length > 0;
      this.hasLines = lines.length > 0;
      this.isEmpty = !this.hasLines;
      this.collectWhere = whereText('collection', this.rules);
      this.deliverWhere = whereText('delivery', this.rules);
      this.sum = summary(lines, this.rules, mode);
    },

    findLine(event) {
      return getLines().find((l) => l.id === event.currentTarget.dataset.id);
    },

    increment(event) {
      const l = this.findLine(event);
      if (l && (l.stock === null || l.qty < l.stock)) setQty(l.id, l.qty + 1);
    },

    decrement(event) {
      const l = this.findLine(event);
      if (l && l.qty > 1) setQty(l.id, l.qty - 1);
    },

    remove(event) {
      const l = this.findLine(event);
      if (!l) return;
      remove(l.id);
      this.announceText = `Removed ${l.name}.`;
      // Focus would drop to <body> with the row gone: keep it in the drawer.
      this.$nextTick(() => this.$refs.closeButton.focus());
    },
  }));
});
