// CSP-safe basket trigger. The drawer itself is initDialog listening for
// `mini-basket-open` on window, so add-to-basket can open it too (PR-CHK-01).
document.addEventListener('alpine:init', () => {
  window.Alpine.data('initBasketButton', () => ({
    open() {
      window.dispatchEvent(new CustomEvent('mini-basket-open'));
    },
  }));
});
