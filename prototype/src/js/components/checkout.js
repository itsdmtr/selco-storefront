// Checkout and order confirmation (design drafts – no design yet, so the
// final site's components in the basket's layout). CSP-safe: templates bind
// only to plain properties.
//
// PROTOTYPE: the lines are the basket kept on this device
// (js/basket-store.js); the basket page hands over its delivery option in
// sessionStorage (HANDOFF). "Place order" stores a summary with the lines
// (ORDER) for the confirmation page and empties the basket. Nothing is sent
// anywhere and no card details are taken.
import { lineExVat, totals } from '../../lib/basket.ts';
import { formatPrice } from '../../lib/format.ts';
import { localise } from '../location-store.js';
import { clear as clearBasket, getLines } from '../basket-store.js';

export const HANDOFF = 'selco-checkout';
const ORDER = 'selco-order';

function read(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked – the next page falls back to the fixture basket
  }
}

/** Called by the basket's checkout links. */
export function handOff(lines, optionId) {
  write(HANDOFF, { lines, optionId });
}

/** Lines that can be ordered: priced and within stock (the basket blocks the rest). */
function orderable(lines) {
  return lines.filter((l) => l.exVat !== null && (l.stock === null || l.qty <= l.stock));
}

/** Everything both pages show about the order, as text. */
function summarise(data, source = getLines(), savedOption = read(HANDOFF)?.optionId) {
  const lines = orderable(source);
  const optionId = savedOption ?? data.options[0].id;
  const option = data.options.find((o) => o.id === optionId) ?? data.options[0];
  const t = totals(lines, option, data.thresholdExVat);
  const loc = data.location ?? {};
  const say = (text) =>
    localise(text, { postcode: loc.deliveryPostcode, branch: loc.collectionBranch });
  const view = (l) => ({
    id: l.id,
    name: l.name,
    img: l.img ?? '',
    hasImg: Boolean(l.img),
    noImg: !l.img,
    qtyText: `${l.qty} × ${formatPrice(l.exVat)}`,
    totalText: formatPrice(lineExVat(l)),
  });
  const collect = lines.filter((l) => l.method === 'collection');
  const deliver = lines.filter((l) => l.method === 'delivery');
  const items = (n) => `${n} ${n === 1 ? 'item' : 'items'}`;
  return {
    collectLines: collect.map(view),
    deliverLines: deliver.map(view),
    hasCollect: collect.length > 0,
    hasDeliver: deliver.length > 0,
    hasLines: lines.length > 0,
    isEmpty: lines.length === 0,
    isNoCollect: lines.length > 0 && collect.length === 0,
    isNoDeliver: lines.length > 0 && deliver.length === 0,
    collectHeading: say(`Collect from ${loc.collectionBranch} · ${items(collect.length)}`),
    deliverHeading: say(`Delivery to ${loc.deliveryPostcode} · ${items(deliver.length)}`),
    branchText: say(loc.collectionBranch ?? ''),
    postcodeText: say(loc.deliveryPostcode ?? ''),
    optionText: `${option.label}`,
    collectSubtotalText: formatPrice(t.collectionExVat),
    deliverSubtotalText: formatPrice(t.deliveryItemsExVat),
    chargeText: t.deliveryChargeExVat === 0 ? 'Free' : formatPrice(t.deliveryChargeExVat),
    hasSavings: t.savingsExVat > 0,
    savingsText: `−${formatPrice(t.savingsExVat)}`,
    subtotalText: formatPrice(t.subtotalExVat),
    vatText: formatPrice(t.vat),
    totalText: formatPrice(t.totalIncVat),
    placeText: `Place order – ${formatPrice(t.totalIncVat)}`,
    countText: items(lines.length),
  };
}

const DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const LONG = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const PLACED = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** The next working days, from 2 working days ahead (the standard lead time – ASSUMPTION). */
function deliveryDates(count = 6, lead = 2, from = new Date()) {
  const out = [];
  const d = new Date(from);
  let skip = lead;
  while (out.length < count) {
    d.setDate(d.getDate() + 1);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    if (weekend) continue;
    if (skip > 1) {
      skip -= 1;
      continue;
    }
    out.push({
      id: `date-${out.length}`,
      value: d.toISOString().slice(0, 10),
      day: DAY.format(d),
      date: DATE.format(d),
      long: LONG.format(d),
      first: out.length === 0,
    });
  }
  return out;
}

/** Order reference – PROTOTYPE, fictional format. */
function reference() {
  return `TST-ORD-${String(Math.floor(Math.random() * 1e6)).padStart(6, '0')}`;
}

document.addEventListener('alpine:init', () => {
  window.Alpine.data('initCheckout', () => ({
    // Summary (see summarise) – plain properties.
    collectLines: [],
    deliverLines: [],
    hasCollect: false,
    hasDeliver: false,
    hasLines: true,
    isEmpty: false,
    isNoCollect: false,
    isNoDeliver: false,
    collectHeading: '',
    deliverHeading: '',
    branchText: '',
    postcodeText: '',
    optionText: '',
    collectSubtotalText: '',
    deliverSubtotalText: '',
    chargeText: '',
    hasSavings: false,
    savingsText: '',
    subtotalText: '',
    vatText: '',
    totalText: '',
    placeText: 'Place order',
    countText: '',
    // Form state.
    dates: [],
    isCard: true,
    isAccount: false,
    hasErrors: false,
    errorText: '',
    placing: false,
    data: null,

    init() {
      this.data = JSON.parse(this.$el.dataset.checkout);
      this.dates = deliveryDates();
      this.render();
    },

    render() {
      Object.assign(this, summarise(this.data));
    },

    onPayment(event) {
      this.isAccount = event.target.value === 'account';
      this.isCard = !this.isAccount;
    },

    /** Clears a field's error as soon as it's filled. */
    onField(event) {
      const input = event.target;
      if (input.getAttribute('aria-invalid') === 'true' && this.valid(input)) this.mark(input, '');
    },

    valid(input) {
      return input.value.trim() !== '' && input.checkValidity();
    },

    message(input) {
      const label = input.dataset.label ?? 'This field';
      if (input.value.trim() === '') return `Enter ${label}`;
      return input.type === 'email'
        ? 'Enter an email address like name@example.com'
        : `Check ${label}`;
    },

    mark(input, text) {
      const error = document.getElementById(`${input.id}-error`);
      input.setAttribute('aria-invalid', text ? 'true' : 'false');
      if (error) {
        error.textContent = text;
        error.hidden = !text;
      }
    },

    place(event) {
      const form = event.target;
      const required = [...form.querySelectorAll('[data-required]')].filter(
        (el) => el.getClientRects().length > 0,
      );
      const invalid = required.filter((el) => !this.valid(el));
      required.forEach((el) => this.mark(el, invalid.includes(el) ? this.message(el) : ''));
      this.hasErrors = invalid.length > 0;
      this.errorText = this.hasErrors
        ? `There ${invalid.length === 1 ? 'is a problem' : `are ${invalid.length} problems`} with your details. Check the ${invalid.length === 1 ? 'field' : 'fields'} marked below.`
        : '';
      if (this.hasErrors) {
        invalid[0].focus();
        return;
      }

      const value = (name) => form.elements[name]?.value ?? '';
      const date = this.dates.find((d) => d.value === value('delivery-date'));
      const address = form.querySelector('[name="address"]:checked');
      write(ORDER, {
        reference: reference(),
        name: value('name').trim(),
        phone: value('phone').trim(),
        placedAt: new Date().toISOString(),
        email: value('email').trim(),
        collector: value('collector').trim() || value('name').trim(),
        address: address?.dataset.address ?? '',
        dateText: date?.long ?? '',
        payment: this.isAccount ? 'account' : 'card',
        lines: getLines(),
        optionId: read(HANDOFF)?.optionId,
      });
      clearBasket();
      this.placing = true;
      window.location.assign('/design/confirmation.html');
    },
  }));

  window.Alpine.data('initConfirmation', () => ({
    collectLines: [],
    deliverLines: [],
    hasCollect: false,
    hasDeliver: false,
    hasLines: true,
    isEmpty: false,
    isNoCollect: false,
    isNoDeliver: false,
    collectHeading: '',
    deliverHeading: '',
    branchText: '',
    postcodeText: '',
    optionText: '',
    collectSubtotalText: '',
    deliverSubtotalText: '',
    chargeText: '',
    hasSavings: false,
    savingsText: '',
    subtotalText: '',
    vatText: '',
    totalText: '',
    placeText: '',
    countText: '',
    reference: 'TST-ORD-000123',
    email: 'your email address',
    collector: '',
    hasCollector: false,
    address: '',
    dateText: '',
    paidLabel: 'Paid by card',
    paymentText: 'Card',
    titleText: 'Thank you, your order is placed',
    phone: '',
    hasPhone: false,
    placedText: '',
    partsText: '',
    hasParts: false,
    isGuest: true,
    copyText: 'Copy',
    copyLabel: 'Copy order reference',

    init() {
      const data = JSON.parse(this.$el.dataset.checkout);
      const order = read(ORDER);
      // The order's own lines – the basket was emptied when it was placed.
      Object.assign(this, summarise(data, order?.lines ?? getLines(), order?.optionId));
      if (order) {
        this.reference = order.reference;
        this.email = order.email || this.email;
        this.collector = order.collector;
        this.address = order.address;
        this.dateText = order.dateText;
        this.phone = order.phone ?? '';
        const account = order.payment === 'account';
        this.paidLabel = account ? 'Paid on trade account' : 'Paid by card';
        this.paymentText = account ? 'Trade account (invoiced)' : 'Debit or credit card';
        this.isGuest = !account;
        const first = (order.name ?? '').split(/\s+/)[0];
        if (first) this.titleText = `Thanks, ${first}. Your order is placed`;
      }
      const placed = order?.placedAt ? new Date(order.placedAt) : new Date();
      this.placedText = `Placed ${PLACED.format(placed)}`;
      this.hasPhone = Boolean(this.phone);
      this.hasCollector = Boolean(this.collector);
      this.hasParts = this.hasCollect && this.hasDeliver;
      this.partsText =
        'Your order comes in 2 parts: one to collect and one delivered. You’ll get updates for each.';
      if (!this.address) this.address = this.$el.dataset.address ?? '';
      if (!this.dateText) this.dateText = deliveryDates(1)[0].long;
    },

    async copyRef() {
      try {
        await navigator.clipboard.writeText(this.reference);
        this.copyText = 'Copied';
      } catch {
        this.copyText = 'Copy failed';
      }
      setTimeout(() => {
        this.copyText = 'Copy';
      }, 2000);
    },

    printPage() {
      window.print();
    },
  }));
});
