// Basket page (ADR 0015 – proposed). CSP-safe: templates bind only to plain
// properties; every derived value is rebuilt by render().
// Figures come from lib/basket.ts so they always agree with each other.
// The lines are the basket kept on this device (js/basket-store.js) – empty
// until products are added; every edit here is written back to it.
// Note: inside methods called from x-for rows, $el is the clicked element and
// $root must be read before the row is removed.
import { lineExVat, lineIncVat, isOverStock, moveLine, totals } from '../../lib/basket.ts';
import { formatPrice } from '../../lib/format.ts';
import { addVat } from '../../lib/vat.ts';
import { localise } from '../location-store.js';
import { handOff } from './checkout.js';
import { getLines, setLines } from '../basket-store.js';

const METHOD_WORD = { collection: 'collection', delivery: 'delivery' };

/** Focus an element once it's rendered (x-for/x-show update asynchronously). */
function focusWhenReady(find, tries = 15) {
  const el = find();
  if ((el && el.getClientRects().length > 0) || tries === 0) {
    el?.focus();
    return;
  }
  setTimeout(() => focusWhenReady(find, tries - 1), 16);
}

document.addEventListener('alpine:init', () => {
  window.Alpine.data('initBasket', () => ({
    // Bound view state – all plain properties.
    collectLines: [],
    deliverLines: [],
    hasCollect: false,
    hasDeliver: false,
    isEmpty: false,
    hasLines: true,
    countText: '',
    collectHeading: '',
    deliverHeading: '',
    collectSubtotalText: '',
    deliverSubtotalText: '',
    thresholdText: '',
    thresholdBar: 'width: 0%',
    chargeText: '',
    hasSavings: false,
    savingsText: '',
    isInc: true,
    isEx: false,
    subtotalText: '',
    vatText: '',
    totalText: '',
    totalLabel: '',
    hasUnknown: false,
    unknownText: '',
    canCheckout: false,
    checkoutBlocked: false,
    checkoutReason: '',
    notice: '',
    noticeText: '',
    hasNotice: false,
    loyalty: '',
    hasLoyalty: false,
    signedIn: false,
    guest: true,
    showGuest: false,
    showUndo: false,
    undoText: '',
    announceText: '',
    showBar: false,
    // Model – not bound directly.
    data: null,
    lines: [],
    mode: 'inc',
    optionId: 'standard',
    removed: null,
    restore: {},

    init() {
      this.data = JSON.parse(this.$el.dataset.basket);
      this.optionId = this.data.options[0].id;
      // Prices follow the header's VAT switch.
      this.mode = document.documentElement.dataset.vatMode === 'inc' ? 'inc' : 'ex';
      window.addEventListener('vat-mode', (event) => {
        this.mode = event.detail.mode === 'inc' ? 'inc' : 'ex';
        this.render();
      });
      this.lines = getLines();
      // "Try again" on an unknown price brings back the last known one
      // (PROTOTYPE – in production it asks Commerce again).
      this.restore = Object.fromEntries(this.lines.map((l) => [l.id, l.knownExVat ?? l.exVat]));
      // The mini basket (or another tab) changed it.
      window.addEventListener('basket-change', () => {
        this.lines = getLines();
        this.render();
      });
      this.render();
      const summary = this.$el.querySelector('[data-summary]');
      if (summary && 'IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
          this.showBar = !entry.isIntersecting;
          // WCAG 2.4.11: keep focused controls clear of the fixed bar.
          document.documentElement.style.scrollPaddingBottom = this.showBar ? '6rem' : '';
        }).observe(summary);
      }
    },

    /** Write the lines back to the basket kept on this device. */
    save() {
      setLines(this.lines);
    },

    // ----- formatting -------------------------------------------------------
    money(exVat) {
      return formatPrice(this.mode === 'ex' ? exVat : addVat(exVat));
    },

    lineAmount(l) {
      return this.mode === 'ex' ? lineExVat(l) : lineIncVat(l);
    },

    viewLine(l) {
      const basis = this.mode === 'ex' ? 'ex. VAT' : 'inc. VAT';
      const known = l.exVat !== null;
      const over = isOverStock(l);
      const other = l.method === 'collection' ? 'delivery' : 'collection';
      return {
        id: l.id,
        inputId: `qty-${l.id}`,
        name: l.name,
        sku: l.sku,
        img: l.img ?? '',
        hasImg: Boolean(l.img),
        noImg: !l.img,
        href: l.href ?? '/site/listing.html',
        qty: l.qty,
        unitText: known ? `${this.money(l.exVat)} ${basis} / ${l.uom}` : '',
        totalText: known ? formatPrice(this.lineAmount(l)) : 'Price unavailable',
        priceKnown: known,
        priceUnknown: !known,
        hasPromo: Boolean(l.promotion && l.wasExVat),
        promoText:
          l.promotion && l.wasExVat
            ? `${l.promotion}: saving ${formatPrice(this.mode === 'ex' ? (l.wasExVat - l.exVat) * l.qty : (addVat(l.wasExVat) - addVat(l.exVat)) * l.qty)}`
            : '',
        hasChanged: Boolean(l.changedFromExVat),
        changedText: l.changedFromExVat
          ? `Price changed from ${this.money(l.changedFromExVat)} when you signed in.`
          : '',
        hasNotice: Boolean(l.notice),
        notice: this.say(l.notice ?? ''),
        isOver: over,
        overText: over
          ? `Only ${l.stock} available for ${METHOD_WORD[l.method]}. Reduce the quantity, or move some to ${other}.`
          : '',
        restricted: Boolean(l.restricted),
        atMin: l.qty <= 1,
        atMax: l.stock !== null && l.qty >= l.stock,
        canMove: !l.other.blockedReason,
        cannotMove: Boolean(l.other.blockedReason),
        moveLabel: l.method === 'collection' ? 'Deliver instead' : 'Collect instead',
        moveReason: this.say(l.other.blockedReason ?? ''),
      };
    },

    // Fixture copy names the location as {collectionBranch}, {deliveryPostcode}
    // and {deliveryBranch}; it follows the customer's chosen location.
    say(text) {
      const loc = this.data.location ?? {};
      const filled = text.replace(/\{(\w+)\}/g, (m, k) => loc[k] ?? m);
      return localise(filled, { postcode: loc.deliveryPostcode, branch: loc.collectionBranch });
    },

    render() {
      const option = this.data.options.find((o) => o.id === this.optionId);
      const t = totals(this.lines, option, this.data.thresholdExVat);
      const collect = this.lines.filter((l) => l.method === 'collection');
      const deliver = this.lines.filter((l) => l.method === 'delivery');
      const sum = (ls) =>
        ls.reduce((a, l) => a + Math.round((this.lineAmount(l) ?? 0) * 100), 0) / 100;

      this.isInc = this.mode !== 'ex';
      this.isEx = this.mode === 'ex';
      this.guest = !this.signedIn;
      this.collectLines = collect.map((l) => this.viewLine(l));
      this.deliverLines = deliver.map((l) => this.viewLine(l));
      this.hasCollect = collect.length > 0;
      this.hasDeliver = deliver.length > 0;
      this.isEmpty = this.lines.length === 0;
      this.hasLines = !this.isEmpty;
      this.hasNotice = Boolean(this.notice) && this.hasLines;
      this.noticeText = this.say(this.notice);
      this.hasLoyalty = Boolean(this.loyalty) && this.hasLines;
      this.showGuest = this.guest && this.hasLines;
      this.countText = `${t.lineCount} ${t.lineCount === 1 ? 'line' : 'lines'}`;
      this.collectHeading = this.say('Collect from {collectionBranch}');
      this.deliverHeading = this.say('Delivery to {deliveryPostcode}');
      this.collectSubtotalText = formatPrice(sum(collect));
      this.deliverSubtotalText = formatPrice(sum(deliver));

      // PR-FUL-10: say what the threshold is measured on.
      const pct = Math.min(
        100,
        Math.round((t.deliveryItemsExVat / this.data.thresholdExVat) * 100),
      );
      this.thresholdBar = `width: ${pct}%`;
      this.thresholdText = t.freeDelivery
        ? 'Your delivery items qualify for free delivery.'
        : `Spend ${formatPrice(t.freeDeliveryRemainingExVat)} ex. VAT more on delivery items for free delivery. Items you collect don’t count.`;
      this.chargeText = t.deliveryChargeExVat === 0 ? 'Free' : this.money(t.deliveryChargeExVat);

      const savings = this.lines.reduce((a, l) => {
        if (!l.wasExVat || l.exVat === null) return a;
        const each =
          this.mode === 'ex' ? l.wasExVat - l.exVat : addVat(l.wasExVat) - addVat(l.exVat);
        return a + Math.round(each * 100) * l.qty;
      }, 0);
      this.hasSavings = savings > 0;
      this.savingsText = `−${formatPrice(savings / 100)}`;

      this.subtotalText = formatPrice(t.subtotalExVat);
      this.vatText = formatPrice(t.vat);
      this.totalText = formatPrice(t.totalIncVat);
      this.totalLabel = this.mode === 'ex' ? 'Total inc. VAT' : 'Total';

      const unknown = this.lines.filter((l) => l.exVat === null).length;
      this.hasUnknown = unknown > 0;
      this.unknownText = unknown
        ? `We can’t confirm the price of ${unknown} ${unknown === 1 ? 'item' : 'items'} right now, so ${unknown === 1 ? 'it isn’t' : 'they aren’t'} in the total.`
        : '';

      this.canCheckout = t.blocked === null;
      this.checkoutBlocked = t.blocked !== null && t.blocked !== 'empty';
      this.checkoutReason =
        t.blocked === 'price'
          ? 'Checkout opens once we can confirm every price.'
          : t.blocked === 'stock'
            ? 'Reduce the quantities marked above to continue.'
            : '';
    },

    // ----- actions ----------------------------------------------------------
    find(event) {
      return this.lines.find((l) => l.id === event.currentTarget.dataset.id);
    },

    setLineQty(line, qty) {
      line.qty = Math.max(1, qty);
      this.save();
    },

    increment(event) {
      const l = this.find(event);
      if (l) this.setLineQty(l, l.qty + 1);
    },

    decrement(event) {
      const l = this.find(event);
      if (l) this.setLineQty(l, l.qty - 1);
    },

    onQty(event) {
      const l = this.find(event);
      const n = Number.parseInt(event.target.value, 10);
      if (l) this.setLineQty(l, Number.isNaN(n) ? l.qty : n);
    },

    remove(event) {
      const root = this.$root; // capture now: the clicked row may be gone later
      const l = this.find(event);
      if (!l) return;
      this.removed = { line: l, index: this.lines.indexOf(l) };
      this.lines = this.lines.filter((x) => x !== l);
      this.undoText = `Removed ${l.qty} × ${l.name} (${METHOD_WORD[l.method]}).`;
      this.showUndo = true;
      this.save();
      focusWhenReady(() => root.querySelector('[data-undo]'));
    },

    undo() {
      const root = this.$root; // capture now: the clicked row may be gone later
      if (!this.removed) return;
      const { line, index } = this.removed;
      this.lines.splice(index, 0, line);
      this.removed = null;
      this.showUndo = false;
      this.announceText = `${line.name} is back in your basket.`;
      this.save();
      focusWhenReady(() => root.querySelector(`[data-line-id="${line.id}"] [data-line-name]`));
    },

    move(event) {
      const root = this.$root; // capture now: the clicked row may be gone later
      const id = event.currentTarget.dataset.id;
      const line = this.lines.find((l) => l.id === id);
      const result = moveLine(this.lines, id);
      if (!result.ok || !line) return;
      this.lines = result.lines;
      const to = line.method === 'collection' ? 'delivery' : 'collection';
      this.announceText = `Moved ${line.qty} × ${line.name} to ${to}. Price and stock updated.`;
      this.save();
      focusWhenReady(() =>
        root.querySelector(`[data-line-id="${result.movedId}"] [data-line-name]`),
      );
    },

    retry(event) {
      const l = this.find(event);
      if (!l) return;
      l.exVat = this.restore[l.id] ?? null;
      this.announceText =
        l.exVat === null ? 'Still unavailable.' : `Price confirmed for ${l.name}.`;
      this.render();
    },

    /** The checkout page picks up these lines and the delivery option. */
    toCheckout() {
      handOff(this.lines, this.optionId);
    },

    chooseOption(event) {
      this.optionId = event.target.dataset.option;
      this.render();
    },
  }));
});
