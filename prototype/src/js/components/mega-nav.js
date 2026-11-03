// CSP-safe mega navigation item. Only one panel is open at a time: opening
// one broadcasts `mega-nav-open`; the others close themselves.
document.addEventListener('alpine:init', () => {
  window.Alpine.data('initMegaNavItem', () => ({
    open: false,
    id: '',

    init() {
      this.id = this.$el.dataset.navId;
    },

    toggle() {
      this.open = !this.open;
      if (this.open) this.$dispatch('mega-nav-open', { id: this.id });
    },

    onOtherOpen(event) {
      if (event.detail.id !== this.id) this.open = false;
    },

    closeAndFocus() {
      if (!this.open) return;
      this.open = false;
      this.$refs.trigger.focus();
    },

    onFocusOut(event) {
      if (!this.$el.contains(event.relatedTarget)) this.open = false;
    },
  }));
});
