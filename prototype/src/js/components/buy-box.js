// PDP buy box (design draft, ADR 0014 – proposed). CSP-safe: no inline
// expressions; derived values are plain properties kept current by sync().
// Config comes from data-config (see partials/buy-box.njk).
import { formatPrice } from '../../lib/format.ts';
import { addVat } from '../../lib/vat.ts';
import { simulateAddError } from './add-sheet.js';
import { localise, savedChoice } from '../location-store.js';
import { add as addToBasket } from '../basket-store.js';

const ADD_DELAY_MS = 700;
const WASTE = 0.1; // ASSUMPTION: 10% for cuts and waste – real rule from product data (PR-PDP-02).
const NO_LIMIT = 999;
const BUYABLE = ['in_stock', 'low', 'always_available'];

/** Stock in words – as availShort in partials/product-tile.njk. */
export function availShort(m) {
  if (m.status === 'in_stock') return m.qty ? `${m.qty} in stock` : 'In stock';
  if (m.status === 'low') return `Only ${m.qty} left`;
  if (m.status === 'out_of_stock') return 'Out of stock';
  if (m.status === 'not_ranged') return 'Not sold here';
  if (m.status === 'always_available') return 'Available to order';
  return 'Can’t check right now';
}

/** Stock limit for a method, or NO_LIMIT when it can always be ordered. */
export function limitFor(m) {
  if (!m.can) return 0;
  if (m.status === 'always_available') return NO_LIMIT;
  return Number(m.qty ?? NO_LIMIT);
}

/** Units needed to cover an area, rounded up, with waste allowance. */
export function unitsForArea(lengthM, widthM, coverageM2) {
  if (!(lengthM > 0 && widthM > 0 && coverageM2 > 0)) return 0;
  return Math.ceil((lengthM * widthM * (1 + WASTE)) / coverageM2);
}

document.addEventListener('alpine:init', () => {
  window.Alpine.data('initBuyBox', () => ({
    qty: 1,
    atMin: true,
    atMax: false,
    stickyQty: '',
    stuck: false,
    // Collect (c) and Deliver (d)
    cUnit: '',
    cBasis: '',
    dUnit: '',
    dBasis: '',
    cLabel: '',
    cTotal: '',
    cOver: false,
    cOverText: '',
    cDisabled: true,
    cBusy: false,
    cAdded: false,
    cAddedText: '',
    cError: false,
    dLabel: '',
    dTotal: '',
    dOver: false,
    dOverText: '',
    dDisabled: true,
    dBusy: false,
    dAdded: false,
    dAddedText: '',
    dError: false,
    // Collect's stock where the customer can switch branch (product pages)
    cStock: '',
    cStatus: '',
    cOk: true,
    cLow: false,
    cHas: true,
    cOut: false,
    // Calculator
    calcText: 'Enter the area to cover.',
    calcButton: 'Use this quantity',
    calcEmpty: true,
    // Not bound
    cfg: null,
    dims: { length: 0, width: 0 },
    calcQty: 0,

    // The panels name the location the page was rendered with; follow the
    // customer's actual choice (see location-store.js).
    say(text) {
      return localise(text, {
        postcode: this.cfg.delivery.place,
        branch: this.cfg.collection.place,
      });
    },

    init() {
      this.cfg = JSON.parse(this.$el.dataset.config);
      this.qty = this.cfg.qty;
      // Final PDP: unit prices follow the header's VAT switch.
      if (this.cfg.followVat) {
        this.cfg.mode = document.documentElement.dataset.vatMode === 'inc' ? 'inc' : 'ex';
        window.addEventListener('vat-mode', (event) => {
          this.cfg.mode = event.detail.mode === 'inc' ? 'inc' : 'ex';
          this.sync();
        });
      }
      // Final PDP options: a pallet is N bags – its price, unit and stock (in
      // pallets) replace the bag's. ASSUMPTION until designed.
      this.base = { exVat: this.cfg.exVat, uom: this.cfg.uom, name: this.cfg.baseName };
      this.per = 1;
      // An option with its own basket line (a door size): its key.
      this.optionKey = this.cfg.optionKey;
      window.addEventListener('pdp-option', (event) => {
        const { multiplier, uom, label, key } = event.detail;
        this.optionKey = key ?? '';
        this.per = multiplier;
        this.cfg.exVat = this.base.exVat * multiplier;
        this.cfg.uom = uom || this.base.uom;
        this.cfg.name = `${this.base.name} – ${label}`;
        this.setQty(this.qty);
      });
      // Product pages: Collect follows the customer's branch (branch pop-up).
      if (this.cfg.branches) {
        const saved = savedChoice();
        if (saved) this.applyBranch(saved.branch);
        window.addEventListener('location-change', (event) => {
          this.applyBranch(event.detail.branch);
          this.cAdded = false;
          this.setQty(this.qty);
        });
      }
      this.sync();
      if ('sticky' in this.$el.dataset && 'IntersectionObserver' in window) {
        this.watchActions(this.$el.querySelector('[data-actions]'));
      }
    },

    applyBranch(name) {
      const branch = this.cfg.branches.find((b) => b.name === name);
      if (!branch) return;
      const { status, qty } = branch.stock;
      Object.assign(this.cfg.collection, {
        status,
        qty,
        place: branch.name,
        can: BUYABLE.includes(status) && this.cfg.priceKnown,
      });
    },

    watchActions(actions) {
      if (!actions) return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          // The root margin reaches far below the viewport, so the panels only
          // stop "intersecting" once they've scrolled up past the top – which
          // also catches jumps (anchors, find-in-page) that skip the viewport.
          this.stuck = !entry.isIntersecting;
          // WCAG 2.4.11: keep focused controls clear of the fixed bar.
          document.documentElement.style.scrollPaddingBottom = this.stuck ? '7rem' : '';
        },
        { rootMargin: '0px 0px 100000px 0px' },
      );
      observer.observe(actions);
    },

    unit(method) {
      const ex = this.cfg.byMethod?.[method] ?? this.cfg.exVat ?? 0;
      return this.cfg.mode === 'ex' ? ex : addVat(ex);
    },

    sync() {
      // Stock is counted in the base unit; an option of N units has a Nth of it.
      const limit = (m) => {
        const n = limitFor(m);
        return n === NO_LIMIT ? n : Math.floor(n / (this.per ?? 1));
      };
      const max = Math.max(limit(this.cfg.collection), limit(this.cfg.delivery), 1);
      this.atMin = this.qty <= 1;
      this.atMax = this.qty >= max;
      this.stickyQty = `Qty ${this.qty}`;
      const c = this.cfg.collection;
      this.cStatus = c.status;
      this.cStock = availShort(c);
      this.cHas = c.can;
      this.cOut = !c.can;
      this.cOk = ['in_stock', 'always_available'].includes(c.status);
      this.cLow = c.status === 'low';
      for (const [k, key, verb] of [
        ['c', 'collection', 'Collect'],
        ['d', 'delivery', 'Deliver'],
      ]) {
        const m = this.cfg[key];
        const available = limit(m);
        const unit = this.unit(key);
        const over = m.can && this.qty > available;
        this[`${k}Over`] = over;
        const where = key === 'collection' && m.place ? ` at ${m.place}` : ' for delivery';
        let overText = '';
        if (over && available === 0)
          overText = `Not enough stock${where} for one ${this.cfg.uom}. Try the other option.`;
        else if (over)
          overText = `Only ${available} available${where}. Lower the quantity or try the other option.`;
        this[`${k}OverText`] = this.say(overText);
        // Not disabled while busy: disabling the focused button would drop focus.
        this[`${k}Disabled`] = !m.can || over;
        this[`${k}Label`] = this[`${k}Busy`] ? 'Adding…' : `${verb} ${this.qty}`;
        this[`${k}Unit`] = formatPrice(unit);
        this[`${k}Basis`] = `${this.cfg.mode === 'ex' ? 'ex.' : 'inc.'} VAT / ${this.cfg.uom}`;
        const total = (Math.round(unit * 100) * this.qty) / 100;
        this[`${k}Total`] = `${this.qty} × ${formatPrice(unit)} = ${formatPrice(total)}`;
      }
    },

    setQty(n) {
      this.qty = Math.min(NO_LIMIT, Math.max(1, n));
      this.cAdded = false;
      this.dAdded = false;
      this.sync();
    },

    increment() {
      this.setQty(this.qty + 1);
    },

    decrement() {
      this.setQty(this.qty - 1);
    },

    onInput(event) {
      const n = Number.parseInt(event.target.value, 10);
      if (!Number.isNaN(n)) this.setQty(n);
    },

    clamp() {
      this.setQty(this.qty || 1);
    },

    add(event) {
      const key = event.currentTarget.dataset.method;
      const k = key === 'collection' ? 'c' : 'd';
      if (this[`${k}Disabled`] || this[`${k}Busy`]) return;
      this[`${k}Busy`] = true;
      this[`${k}Added`] = false;
      this[`${k}Error`] = false;
      this.sync();
      setTimeout(() => {
        this[`${k}Busy`] = false;
        if (simulateAddError()) {
          this[`${k}Error`] = true;
        } else {
          if (this.cfg.item) this.toBasket(key);
          const where =
            key === 'collection' ? `for collection` : `for delivery to ${this.cfg.delivery.place}`;
          this[`${k}AddedText`] = this.say(`Added ${this.qty} ${where}.`);
          this[`${k}Added`] = true;
          // The panel's status region announces it; the toast is only for the
          // sticky bar, when the panel is off screen.
          if (this.stuck)
            window.dispatchEvent(
              new CustomEvent('toast', {
                detail: {
                  type: 'success',
                  message: `Added ${this.qty} × ${this.cfg.name} ${where}.`,
                },
              }),
            );
        }
        this.sync();
      }, ADD_DELAY_MS);
    },

    // Product pages: the real basket, at the chosen option's price, unit and
    // stock; then the "Added to basket" panel.
    toBasket(key) {
      const other = key === 'collection' ? 'delivery' : 'collection';
      const limit = (m) => {
        const n = limitFor(m);
        return n === NO_LIMIT ? null : Math.floor(n / (this.per ?? 1));
      };
      const exFor = (m) => this.cfg.byMethod?.[m] ?? this.cfg.exVat;
      const line = addToBasket(this.cfg.item, key, this.qty, {
        optionKey: this.optionKey || (this.per > 1 ? `x${this.per}` : undefined),
        name: this.cfg.name,
        uom: this.cfg.uom,
        exVat: exFor(key),
        stock: limit(this.cfg[key]),
        otherExVat: exFor(other),
        otherStock: limit(this.cfg[other]),
      });
      window.dispatchEvent(
        new CustomEvent('basket-added', { detail: { line, qty: this.qty, item: this.cfg.item } }),
      );
    },

    openBasket() {
      window.dispatchEvent(new CustomEvent('mini-basket-open'));
    },

    onDimension(event) {
      const n = Number.parseFloat(event.target.value.replace(',', '.'));
      this.dims[event.target.dataset.dim] = Number.isFinite(n) ? n : 0;
      this.calcQty = unitsForArea(this.dims.length, this.dims.width, this.cfg.coverage);
      this.calcEmpty = this.calcQty === 0;
      const area = Math.round(this.dims.length * this.dims.width * 100) / 100;
      this.calcText = this.calcEmpty
        ? 'Enter the area to cover.'
        : `${area} m² needs ${this.calcQty} ${this.calcQty === 1 ? this.cfg.uom : this.cfg.unitPlural}.`;
      this.calcButton = this.calcEmpty ? 'Use this quantity' : `Use ${this.calcQty}`;
    },

    useCalc() {
      if (this.calcQty > 0) this.setQty(this.calcQty);
    },
  }));
});

// "Check other branches" links point at #stock-finder. Where the page has the
// stock finder dialog, open it instead of jumping to the anchor (PR-LOC-11).
document.addEventListener('click', (event) => {
  const link = event.target instanceof Element && event.target.closest('a[href="#stock-finder"]');
  const finder = document.getElementById('stock-finder');
  if (!link || !(finder instanceof HTMLDialogElement)) return;
  event.preventDefault();
  finder.showModal();
});
