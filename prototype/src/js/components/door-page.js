// Door page – door builder concept (partials/site/doors.njk). CSP-safe.
//   initDoorPage – the chosen size (the product page's size pills) goes into
//   the "Build the complete door" link, so the builder starts with this door
//   in this size. The rest of the page is the product page's (pdp.js,
//   buy-box.js).
document.addEventListener('alpine:init', () => {
  const { Alpine } = window;

  Alpine.data('initDoorPage', () => ({
    init() {
      const pdp = this.$root.closest('[data-pdp]');
      pdp.addEventListener('change', (event) => {
        const index = event.target.dataset.sizeIndex;
        if (index === undefined) return;
        const url = new URL(this.$root.dataset.builderHref, window.location.origin);
        url.searchParams.set('size', index);
        this.$refs.builderLink.href = `${url.pathname}${url.search}`;
      });
    },
  }));
});
