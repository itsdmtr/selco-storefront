// CSP-safe "Try again" for data-unavailable states (PR-XCT-10): re-fetches
// in place without restarting the journey. Dispatches `data-retry`; the data
// layer listens and re-renders. In the static gallery it just shows progress.
document.addEventListener('alpine:init', () => {
  window.Alpine.data('initRetry', () => ({
    busy: false,
    label: 'Try again',

    retry() {
      if (this.busy) return;
      this.busy = true;
      this.label = 'Trying again…';
      this.$dispatch('data-retry', { source: this.$el.closest('[data-sku]')?.dataset.sku ?? null });
      setTimeout(() => {
        this.busy = false;
        this.label = 'Try again';
      }, 1200);
    },
  }));
});
