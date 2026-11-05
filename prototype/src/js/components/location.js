// Delivery postcode / collection branch (PR-LOC-01/02/03). CSP-safe.
//   initPostcodeModal – the postcode modal; opens itself on the first visit
//   initLocation      – the header's "Where do you want your items?" button
// The choice is kept on this device. PROTOTYPE: whatever is typed, the one
// suggestion is the postcode in the modal's data-postcode.
import {
  SKIPPED,
  readRaw as read,
  writeRaw as write,
  savedChoice,
  localise,
} from '../location-store.js';

document.addEventListener('alpine:init', () => {
  const { Alpine } = window;

  Alpine.data('initPostcodeModal', () => ({
    query: '',
    expanded: false,
    active: -1,
    activeId: null,
    optionSelected: 'false',
    optionClass: '',
    selected: false,
    error: '',
    invalid: 'false',

    init() {
      // First visit: nothing chosen and not skipped yet (site pages only).
      if (this.$root.dataset.autoOpen === 'true' && read() === null)
        this.$nextTick(() => this.open());
    },

    open() {
      const saved = savedChoice();
      this.query = saved ? saved.postcode : '';
      this.selected = Boolean(saved);
      this.setError('');
      this.collapse();
      if (!this.$refs.dialog.open) this.$refs.dialog.showModal();
      this.$refs.input.focus();
    },

    close() {
      this.$refs.dialog.close();
    },

    // --- combobox --------------------------------------------------------
    onInput(event) {
      this.query = event.target.value;
      this.selected = false;
      this.setError('');
      if (this.query.trim()) this.expand(-1);
      else this.collapse();
    },

    onKeydown(event) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (this.query.trim()) this.expand(0);
      } else if (event.key === 'Enter' && this.expanded && this.active === 0) {
        event.preventDefault();
        this.choose();
      } else if (event.key === 'Escape' && this.expanded) {
        // Close the list, not the modal.
        event.preventDefault();
        event.stopPropagation();
        this.collapse();
      }
    },

    onBlur() {
      this.collapse();
    },

    highlight() {
      this.expand(0);
    },

    expand(active) {
      this.expanded = true;
      this.active = active;
      this.activeId = active === 0 ? 'postcode-option-0' : null;
      this.optionSelected = active === 0 ? 'true' : 'false';
      this.optionClass = active === 0 ? 'bg-brand-subtle' : '';
    },

    collapse() {
      this.expanded = false;
      this.active = -1;
      this.activeId = null;
      this.optionSelected = 'false';
      this.optionClass = '';
    },

    choose() {
      this.query = this.$root.dataset.postcode;
      this.selected = true;
      this.setError('');
      this.collapse();
      this.$refs.input.focus();
    },

    setError(message) {
      this.error = message;
      this.invalid = message ? 'true' : 'false';
    },

    // --- actions ---------------------------------------------------------
    confirm() {
      if (!this.selected) {
        this.setError(
          this.query.trim()
            ? 'Choose your postcode from the list.'
            : 'Enter your postcode, or continue without one.',
        );
        if (this.query.trim()) this.expand(-1);
        this.$refs.input.focus();
        return;
      }
      const choice = { postcode: this.$root.dataset.postcode, branch: this.$root.dataset.branch };
      write(JSON.stringify(choice));
      window.dispatchEvent(new CustomEvent('location-change', { detail: choice }));
      this.close();
    },

    skip() {
      this.close();
    },

    // Escape: close the list first; a second Escape skips (Escape with the
    // list open is stopped in onKeydown, but the dialog may still fire cancel).
    onCancel(event) {
      if (this.expanded) {
        event.preventDefault();
        this.collapse();
      }
    },

    // A click on the ::backdrop targets the <dialog> element itself.
    onBackdropClick(event) {
      if (event.target === this.$refs.dialog) this.close();
    },

    // However it closes without a choice, don't ask again on the next visit.
    onClose() {
      if (read() === null) write(SKIPPED);
      this.collapse();
    },
  }));

  Alpine.data('initLocation', () => ({
    chosen: false,
    unset: true,
    postcode: '',
    branch: '',

    init() {
      this.apply(savedChoice());
    },

    apply(choice) {
      this.chosen = Boolean(choice);
      this.unset = !choice;
      this.postcode = choice ? choice.postcode : '';
      this.branch = choice ? choice.branch : '';
    },

    onChange(event) {
      this.apply(event.detail);
    },

    openChooser() {
      window.dispatchEvent(new CustomEvent('open-postcode'));
    },
  }));
});

// --- Draft pages ------------------------------------------------------------
// A [data-loc-scope] element was rendered with the prototype's one choice
// (data-loc-postcode / data-loc-branch). Its text follows the customer's
// actual choice: the rendered values when chosen, "your postcode" / "your
// branch" when not. [data-loc-show="set"] only shows once a location is set,
// and [data-open-postcode] links open the postcode modal.
const originals = new WeakMap();

function paintScope(scope, choice) {
  const rendered = { postcode: scope.dataset.locPostcode, branch: scope.dataset.locBranch };
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.parentElement?.closest('script, style, template, #postcode-modal')
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!originals.has(node)) originals.set(node, node.nodeValue);
    const text = localise(originals.get(node), rendered, choice);
    if (text !== node.nodeValue) node.nodeValue = text;
  }
  scope.querySelectorAll('[data-loc-show="set"]').forEach((el) => {
    el.hidden = !choice;
  });
}

function paint(choice = savedChoice()) {
  document.querySelectorAll('[data-loc-scope]').forEach((scope) => paintScope(scope, choice));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => paint());
else paint();
window.addEventListener('location-change', (event) => paint(event.detail));

document.addEventListener('click', (event) => {
  const link = event.target.closest('[data-open-postcode]');
  if (!link || !document.getElementById('postcode-modal')) return;
  event.preventDefault();
  window.dispatchEvent(new CustomEvent('open-postcode'));
});
