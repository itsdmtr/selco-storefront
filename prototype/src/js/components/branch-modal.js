// Collection branch pop-up (product pages; partials/site/branch-modal.njk).
// CSP-safe. Opens on 'open-branch' (detail.branch preselects a branch);
// Confirm saves the branch with the postcode and announces 'location-change',
// which the header, the buy box and every [data-loc-scope] follow.
import { savedChoice, writeRaw } from '../location-store.js';

document.addEventListener('alpine:init', () => {
  window.Alpine.data('initBranchModal', () => ({
    query: '',
    near: '',
    none: false,
    opener: null,

    init() {
      this.query = this.$root.dataset.postcode;
      this.near = this.query;
    },

    radios() {
      return [...this.$refs.list.querySelectorAll('input[type="radio"]')];
    },

    open(event) {
      const saved = savedChoice();
      this.query = saved ? saved.postcode : this.$root.dataset.postcode;
      this.near = this.query;
      const branch = event?.detail?.branch ?? (saved ? saved.branch : this.$root.dataset.branch);
      const radios = this.radios();
      (radios.find((r) => r.value === branch) ?? radios[0]).checked = true;
      this.opener = document.activeElement;
      this.$refs.dialog.showModal();
      this.$refs.list.scrollTop = 0;
      const checked = this.radios().find((r) => r.checked);
      checked.focus({ preventScroll: true });
      checked.closest('li').scrollIntoView({ block: 'nearest' });
    },

    close() {
      this.$refs.dialog.close();
      this.opener?.focus?.();
    },

    // PROTOTYPE: the list stays the same whatever is typed.
    onQuery(event) {
      this.query = event.target.value;
      this.near = this.query.trim() || this.$root.dataset.postcode;
    },

    noop() {},

    onStockOnly(event) {
      const only = event.target.checked;
      let shown = 0;
      this.$refs.list.querySelectorAll('[data-branch-item]').forEach((li) => {
        li.hidden = only && li.dataset.hasStock !== 'true';
        if (!li.hidden) shown += 1;
      });
      this.none = shown === 0;
    },

    confirm() {
      const radio = this.radios().find((r) => r.checked && !r.closest('li').hidden);
      if (!radio) return;
      const saved = savedChoice();
      const choice = {
        postcode: saved ? saved.postcode : this.$root.dataset.postcode,
        branch: radio.value,
      };
      writeRaw(JSON.stringify(choice));
      window.dispatchEvent(new CustomEvent('location-change', { detail: choice }));
      window.dispatchEvent(
        new CustomEvent('toast', {
          detail: { type: 'success', message: `You’ll collect from ${choice.branch}.` },
        }),
      );
      this.close();
    },

    // A click on the ::backdrop targets the <dialog> element itself.
    onBackdropClick(event) {
      if (event.target === this.$refs.dialog) this.close();
    },
  }));
});

// Collect's "Change" and the stock links open the pop-up where the page has it.
document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const link = target?.closest('[data-open-branch], a[href="#stock-finder"]');
  if (!link || !document.getElementById('branch-modal')) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  window.dispatchEvent(new CustomEvent('open-branch', { detail: { branch: link.dataset.branch } }));
});
