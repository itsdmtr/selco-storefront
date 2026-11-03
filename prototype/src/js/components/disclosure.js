// CSP-safe disclosure (accordion item / dropdown).
document.addEventListener('alpine:init', () => {
  window.Alpine.data('initDisclosure', () => ({
    open: false,

    toggle() {
      this.open = !this.open;
    },

    close() {
      this.open = false;
    },
  }));
});

// CSP-safe dismissible element (alerts).
document.addEventListener('alpine:init', () => {
  window.Alpine.data('initDismissible', () => ({
    visible: true,

    close() {
      this.visible = false;
    },
  }));
});
