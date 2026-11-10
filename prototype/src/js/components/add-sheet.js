// Listing add flows (design draft, ADR 0013 – proposed). CSP-safe: no inline
// expressions, no getters for bound state (derived values are plain
// properties kept up to date by `sync()`).
//   initTileAdd   – tile "Add": opens the method chooser sheet
//   initAddSheet  – the sheet (partials/add-sheet.njk)
//   initQuickAdd  – list-view Collect / Deliver buttons (direct add + toast)
//   initViewToggle – Grid / List on the listing
import { formatPrice } from '../../lib/format.ts';
import { addVat } from '../../lib/vat.ts';
import { add as addToBasket } from '../basket-store.js';

const BUYABLE = new Set(['in_stock', 'low', 'always_available']);
const ADD_DELAY_MS = 700;

/** Longer availability text for the sheet. Mirrors availShort in product-tile.njk. */
export function stockText(s) {
  switch (s.status) {
    case 'in_stock':
      return `${s.qty} in stock`;
    case 'low':
      return `Only ${s.qty} left`;
    case 'out_of_stock':
      return 'Out of stock';
    case 'not_ranged':
      return 'Not sold at this branch';
    case 'always_available':
      return 'Available to order';
    case 'restricted':
      return 'Age-restricted – collection only';
    case 'company_level':
      return 'Enter your postcode to check stock';
    default:
      return 'Stock temporarily unavailable';
  }
}

/** Display unit price for a method, on the page's VAT basis. */
export function unitPrice(t, method, mode) {
  const ex = t.price.byMethod?.[method] ?? t.price.exVat;
  return mode === 'ex' ? ex : addVat(ex);
}

export function maxFor(s) {
  if (s.status === 'always_available') return 99;
  return Math.max(1, Number(s.qty ?? 1));
}

// Focus an element once x-show has rendered it (Alpine applies x-show
// asynchronously), then run `then`. Gives up after ~10 frames.
function focusWhenVisible(el, then, tries = 10) {
  if (el.getClientRects().length > 0 || tries === 0) {
    el.focus();
    then();
    return;
  }
  setTimeout(() => focusWhenVisible(el, then, tries - 1), 16);
}

export function simulateAddError() {
  const box = document.querySelector('[data-simulate-add-error]');
  if (box?.checked) return true;
  return new URLSearchParams(window.location.search).getAll('simulate').includes('add-error');
}

document.addEventListener('alpine:init', () => {
  const { Alpine } = window;

  Alpine.data('initTileAdd', () => ({
    choose() {
      const detail = JSON.parse(this.$el.dataset.product);
      window.dispatchEvent(new CustomEvent('open-add-sheet', { detail }));
    },
  }));

  Alpine.data('initAddSheet', () => ({
    // Product
    name: '',
    sku: '',
    basis: '',
    // Per method
    cPlace: '',
    cText: '',
    cPrice: '',
    cBlocked: true,
    dPlace: '',
    dText: '',
    dPrice: '',
    dBlocked: true,
    method: 'collection',
    isCollect: false,
    isDeliver: false,
    // Quantity
    qty: 1,
    max: 99,
    atMin: true,
    atMax: false,
    limitText: '',
    totalText: '',
    // View
    title: 'Add to basket',
    choosing: true,
    adding: false,
    added: false,
    failed: false,
    addLabel: 'Add to basket',
    addedText: '',
    addedDetail: '',
    // Not bound
    units: { collection: 0, delivery: 0 },
    maxes: { collection: 99, delivery: 99 },
    loc: {},

    openFor(event) {
      const { t, mode, loc } = event.detail;
      this.loc = loc ?? {};
      this.name = t.name;
      this.sku = t.sku;
      this.basis = `${mode === 'ex' ? 'ex. VAT' : 'inc. VAT'}`;
      this.units = {
        collection: unitPrice(t, 'collection', mode),
        delivery: unitPrice(t, 'delivery', mode),
      };
      this.maxes = { collection: maxFor(t.collection), delivery: maxFor(t.delivery) };

      this.cPlace = this.loc.collectionBranch ? `From ${this.loc.collectionBranch}` : '';
      this.dPlace = this.loc.deliveryPostcode
        ? `To ${this.loc.deliveryPostcode}${this.loc.deliveryBranch ? ` from ${this.loc.deliveryBranch}` : ''}`
        : '';
      this.cText = stockText(t.collection);
      this.dText = stockText(t.delivery);
      this.cPrice = `${formatPrice(this.units.collection)} / ${t.uom}`;
      this.dPrice = `${formatPrice(this.units.delivery)} / ${t.uom}`;
      this.cBlocked = !BUYABLE.has(t.collection.status);
      this.dBlocked = !BUYABLE.has(t.delivery.status);

      this.title = 'Add to basket';
      this.choosing = true;
      this.added = false;
      this.adding = false;
      this.failed = false;
      this.qty = 1;
      this.select(this.cBlocked ? 'delivery' : 'collection');
      this.$refs.dialog.showModal();
    },

    pick(event) {
      this.select(event.target.dataset.method);
    },

    select(method) {
      this.method = method;
      this.isCollect = method === 'collection';
      this.isDeliver = method === 'delivery';
      this.max = this.maxes[method];
      this.qty = Math.min(this.qty, this.max);
      this.failed = false;
      this.sync();
    },

    sync() {
      this.atMin = this.qty <= 1;
      this.atMax = this.qty >= this.max;
      this.limitText = `Maximum available is ${this.max}`;
      const pence = Math.round(this.units[this.method] * 100) * this.qty;
      this.totalText = formatPrice(pence / 100);
      this.addLabel = this.adding
        ? 'Adding…'
        : `Add ${this.qty} for ${this.isCollect ? 'collection' : 'delivery'}`;
    },

    increment() {
      if (this.qty < this.max) this.qty += 1;
      this.sync();
    },

    decrement() {
      if (this.qty > 1) this.qty -= 1;
      this.sync();
    },

    onInput(event) {
      const n = Number.parseInt(event.target.value, 10);
      if (!Number.isNaN(n)) this.qty = Math.min(this.max, Math.max(1, n));
      this.sync();
    },

    clamp() {
      this.qty = Math.min(this.max, Math.max(1, this.qty || 1));
      this.sync();
    },

    add() {
      if (this.adding) return;
      this.adding = true;
      this.failed = false;
      this.sync();
      setTimeout(() => {
        this.adding = false;
        if (simulateAddError()) {
          this.failed = true;
          this.sync();
          return;
        }
        const where = this.isCollect
          ? `collection from ${this.loc.collectionBranch ?? 'your branch'}`
          : `delivery to ${this.loc.deliveryPostcode ?? 'your postcode'}`;
        this.title = 'Added to basket';
        this.addedText = `${this.qty} × ${this.name}`;
        this.addedDetail = `Added for ${where}. ${this.totalText} ${this.basis}.`;
        // Show and focus the confirmation BEFORE hiding the form: Chromium moves
        // focus to the dialog's first control when the focused button is hidden.
        this.added = true;
        this.sync();
        focusWhenVisible(this.$refs.addedHeading, () => {
          this.choosing = false;
        });
      }, ADD_DELAY_MS);
    },

    close() {
      this.$refs.dialog.close();
    },

    onClose() {
      this.adding = false;
    },

    // A click on the ::backdrop targets the <dialog> element itself.
    onBackdropClick(event) {
      if (event.target === this.$refs.dialog) this.close();
    },
  }));

  // Cards with basket details (data-item) add to the basket and open the
  // "Added to basket" panel; older draft cards only confirm with a toast.
  Alpine.data('initQuickAdd', () => ({
    busy: false,

    add() {
      if (this.busy) return;
      this.busy = true;
      const { name, method, qtyInput } = this.$el.dataset;
      const qty = Number(document.getElementById(qtyInput)?.value) || 1;
      const raw = this.$el.closest('[data-item]')?.dataset.item;
      setTimeout(() => {
        this.busy = false;
        if (simulateAddError()) {
          window.dispatchEvent(
            new CustomEvent('toast', {
              detail: {
                type: 'error',
                message: `We couldn’t add ${name} to your basket. Please try again.`,
              },
            }),
          );
        } else if (raw) {
          const item = JSON.parse(raw);
          const line = addToBasket(item, method, qty);
          window.dispatchEvent(new CustomEvent('basket-added', { detail: { line, qty, item } }));
        } else {
          window.dispatchEvent(
            new CustomEvent('toast', {
              detail: { type: 'success', message: `Added ${qty} × ${name} for ${method}.` },
            }),
          );
        }
      }, ADD_DELAY_MS);
    },
  }));

  Alpine.data('initViewToggle', () => ({
    isGrid: true,
    isList: false,

    init() {
      try {
        if (window.localStorage.getItem('selco-plp-view') === 'list') this.set('list');
      } catch {
        // Storage blocked – default to grid.
      }
    },

    choose(event) {
      this.set(event.currentTarget.dataset.view);
    },

    set(view) {
      this.isGrid = view !== 'list';
      this.isList = view === 'list';
      try {
        window.localStorage.setItem('selco-plp-view', view);
      } catch {
        // Storage blocked – the choice lasts for this page only.
      }
    },
  }));
});
