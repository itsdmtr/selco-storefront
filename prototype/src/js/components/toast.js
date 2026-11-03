// CSP-safe toasts. Anything can dispatch `toast` on window:
//   window.dispatchEvent(new CustomEvent('toast', { detail: { type, message } }))
// Errors stay until dismissed; others clear after 6 s (WCAG 2.2.1 – the same
// message is also available on the page where it matters).
let nextId = 1;
const LABELS = {
  info: 'Information',
  success: 'Success',
  warning: 'Warning',
  error: 'Error',
  unavailable: 'Temporarily unavailable',
};

document.addEventListener('alpine:init', () => {
  window.Alpine.data('initToasts', () => ({
    toasts: [],

    add(event) {
      const type = event.detail.type ?? 'info';
      // Precompute display text: CSP Alpine can't evaluate comparisons inline.
      const toast = {
        id: String(nextId++),
        type,
        label: LABELS[type] ?? 'Information',
        message: event.detail.message ?? '',
      };
      this.toasts.push(toast);
      if (toast.type !== 'error') setTimeout(() => this.remove(toast.id), 6000);
    },

    dismiss(event) {
      this.remove(event.currentTarget.dataset.id);
    },

    remove(id) {
      this.toasts = this.toasts.filter((t) => t.id !== id);
    },
  }));

  // Gallery trigger: reads type/message from data-* attributes.
  window.Alpine.data('initToastTrigger', () => ({
    fire() {
      const { type, message } = this.$el.dataset;
      window.dispatchEvent(new CustomEvent('toast', { detail: { type, message } }));
    },
  }));
});
