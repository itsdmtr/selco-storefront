// Shared by the basket side panels (partials/site/basket-panels.njk): a
// native <dialog> that slides in from the right and back out (.side-panel in
// main.css, ease-out). Spread into an Alpine component; needs x-ref="dialog"
// and x-ref="closeButton".
import { afterTransition } from '../after-transition.js';

export const sidePanel = {
  opener: null,

  openPanel() {
    const dialog = this.$refs.dialog;
    // Safari doesn't focus a clicked button; remember what had focus.
    this.opener = document.activeElement;
    if (!dialog.open) dialog.showModal();
    this.$refs.closeButton.focus();
    // Two frames: the closed position is painted before the slide starts.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        dialog.dataset.state = 'open';
      }),
    );
  },

  close() {
    const dialog = this.$refs.dialog;
    if (!dialog.open || dialog.dataset.state === 'closing') return;
    dialog.dataset.state = 'closing';
    afterTransition(dialog, () => dialog.close());
  },

  // Escape: slide out instead of closing at once.
  onCancel(event) {
    event.preventDefault();
    this.close();
  },

  onClose() {
    this.$refs.dialog.dataset.state = 'closed';
    if (this.opener?.isConnected) this.opener.focus();
  },

  // A click on the ::backdrop targets the <dialog> element itself.
  onBackdropClick(event) {
    if (event.target === this.$refs.dialog) this.close();
  },
};
