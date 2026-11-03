// Data demo: product cards fed by local Supabase through the data-access
// module. Persona, location and simulated failures can be switched live.
// The card markup here is a client-side rendition of partials/product-card.njk
// (Hyvä renders server-side); the partial remains the canonical markup.
import {
  getCurrentCustomer,
  getProducts,
  resolveLocation,
  setSimulation,
  signInAsPersona,
  simulationFlags,
} from '../data/index.ts';
import { formatPrice } from '../lib/format.ts';
import { addVat } from '../lib/vat.ts';

const AVAILABILITY_TEXT = {
  in_stock: (a) => `${a.quantity} in stock${a.branch ? ` at ${a.branch.name}` : ''}`,
  low: (a) => `Only ${a.quantity} left${a.branch ? ` at ${a.branch.name}` : ''}`,
  out_of_stock: (a) => `Out of stock${a.branch ? ` at ${a.branch.name}` : ''}`,
  not_ranged: (a) => (a.branch ? `Not sold at ${a.branch.name}` : 'Not available to your postcode'),
  always_available: () => 'Available to order',
  restricted: () => 'Collection only – age-restricted',
  company_level: () => 'In stock across our branches',
  unavailable: () => 'Stock temporarily unavailable',
};

function present(item, mode) {
  const p = item.selco_price;
  const show = (exVat, vatRate) => formatPrice(mode === 'ex' ? exVat : addVat(exVat, vatRate));
  const other = (exVat, vatRate) => formatPrice(mode === 'ex' ? addVat(exVat, vatRate) : exVat);
  const [mainLabel, otherLabel] = mode === 'ex' ? ['ex. VAT', 'inc. VAT'] : ['inc. VAT', 'ex. VAT'];
  const a = item.selco_availability;
  const unknown =
    p.status === 'unavailable' ||
    a.collection.status === 'unavailable' ||
    a.delivery.status === 'unavailable';
  const uom = item.selco_attributes.alt_uom;
  return {
    key: item.sku,
    name: item.name,
    sku: item.sku,
    badge: item.selco_attributes.badge ?? '',
    hasBadge: Boolean(item.selco_attributes.badge),
    priceAvailable: p.status === 'available',
    priceUnavailable: p.status === 'unavailable',
    priceMain: p.status === 'available' ? show(p.exVat, p.vatRate) : '',
    priceMainLabel: `${mainLabel} / ${item.selco_attributes.unit_of_measure}`,
    priceOther: p.status === 'available' ? `${other(p.exVat, p.vatRate)} ${otherLabel}` : '',
    altUom:
      p.status === 'available' && uom
        ? `${show(p.exVat / uom.per_unit, p.vatRate)} per ${uom.label} ${mainLabel}`
        : '',
    hasSaving: p.status === 'available' && p.standardExVat > p.exVat,
    standardText:
      p.status === 'available' ? `Standard price ${show(p.standardExVat, p.vatRate)}` : '',
    savingText:
      p.status === 'available' ? `Save ${show(p.standardExVat - p.exVat, p.vatRate)}` : '',
    reason: p.status === 'available' && p.reason ? p.reason : '',
    byMethod:
      p.status === 'available' && p.byMethod
        ? p.byMethod
            .map(
              (m) =>
                `${m.method === 'collection' ? 'Collect' : 'Delivery'} ${show(m.exVat, p.vatRate)}`,
            )
            .join(' · ')
        : '',
    collectStatus: a.collection.status,
    collectText: AVAILABILITY_TEXT[a.collection.status](a.collection),
    deliverStatus: a.delivery.status,
    deliverText: AVAILABILITY_TEXT[a.delivery.status](a.delivery),
    canCollect: a.collection.buyable,
    canDeliver: a.delivery.buyable,
    cannotCollect: !a.collection.buyable,
    cannotDeliver: !a.delivery.buyable,
    blocked: unknown,
  };
}

document.addEventListener('alpine:init', () => {
  window.Alpine.data('initDataDemo', () => ({
    persona: 'anonymous',
    postcode: 'ZY1 4AB',
    location: null,
    locationText: 'No location set – showing company-level stock and standard prices (PR-LOC-16).',
    customerText: 'Signed out',
    items: [],
    loading: false,
    error: '',
    flags: [],
    // Plain booleans for :checked – the CSP build can't evaluate includes().
    simPrice: false,
    simStock: false,
    simSlow: false,
    vatMode: 'inc',

    async init() {
      this.flags = [...simulationFlags()];
      this.syncFlags();
      await this.applyPostcode();
    },

    syncFlags() {
      this.simPrice = this.flags.includes('price-unavailable');
      this.simStock = this.flags.includes('stock-unavailable');
      this.simSlow = this.flags.includes('slow');
    },

    async onPersonaChange(event) {
      this.persona = event.target.value;
      this.loading = true;
      try {
        await signInAsPersona(this.persona);
        await this.load();
      } catch (e) {
        this.error = String(e.message ?? e);
        this.loading = false;
      }
    },

    onPostcodeInput(event) {
      this.postcode = event.target.value;
    },

    async applyPostcode() {
      this.loading = true;
      this.error = '';
      if (this.postcode.trim() === '') {
        this.location = null;
        this.locationText =
          'No location set – showing company-level stock and standard prices (PR-LOC-16).';
        return this.load();
      }
      const result = await resolveLocation(this.postcode).catch((e) => ({
        status: 'unavailable',
        error: e,
      }));
      if (result.status === 'resolved') {
        this.location = result;
        const del = result.deliveryBranch
          ? `deliver to ${result.postcode} from ${result.deliveryBranch.name}`
          : `we don't deliver to ${result.postcode} (PR-LOC-20)`;
        this.locationText = `Collect from ${result.collectionBranch.name}; ${del}.`;
      } else {
        this.location = null;
        this.locationText =
          result.status === 'invalid'
            ? `“${result.postcode}” isn't a valid UK postcode. Showing company-level view.`
            : result.status === 'unknown'
              ? `We couldn't find ${result.postcode}. Try ZY1–ZY4 or ZY9.`
              : 'Branch lookup is temporarily unavailable. Showing company-level view.';
      }
      return this.load();
    },

    async clearLocation() {
      this.postcode = '';
      await this.applyPostcode();
    },

    async toggleFlag(event) {
      const flag = event.target.dataset.flag;
      this.flags = event.target.checked
        ? [...new Set([...this.flags, flag])]
        : this.flags.filter((f) => f !== flag);
      setSimulation(this.flags);
      this.syncFlags();
      await this.load();
    },

    async load() {
      this.loading = true;
      this.error = '';
      try {
        const customer = await getCurrentCustomer();
        this.persona = customer?.type ?? 'anonymous';
        this.vatMode = customer?.type === 'trade' ? 'ex' : 'inc';
        this.customerText = customer
          ? `${customer.displayName} (${customer.type === 'trade' ? `trade account ${customer.tradeAccount?.accountNumber}, ${customer.tradeAccount?.loyaltyTier ?? 'no tier'}` : 'DIY'})`
          : 'Signed out';
        const result = await getProducts(this.location);
        this.items = result.items.map((i) => present(i, this.vatMode));
      } catch (e) {
        this.error = `${String(e.message ?? e)}. Is local Supabase running (pnpm db:start) and prototype/.env.local set?`;
        this.items = [];
      } finally {
        this.loading = false;
      }
    },

    async onRetry() {
      await this.load();
    },
  }));
});
