// CSP-safe wrapper around native <dialog>. Put x-ref="dialog" on the dialog
// and x-data="initDialog" on a parent that also holds the trigger.
document.addEventListener('alpine:init', () => {
  window.Alpine.data('initDialog', () => ({
    isOpen: false,

    open() {
      this.$refs.dialog.showModal();
      this.isOpen = true;
    },

    close() {
      this.$refs.dialog.close();
    },

    onClose() {
      this.isOpen = false;
    },

    // A click on the ::backdrop targets the <dialog> element itself.
    onBackdropClick(event) {
      if (event.target === this.$refs.dialog) this.close();
    },
  }));
});
