// Product page (Figma 1.4_PDP 11856:11233). CSP-safe.
//   initPdp     – options switch the price, Add to project list, Share
//   initGallery – thumbnails jump to a slide; swiping updates the thumbnail
const toast = (type, message) =>
  window.dispatchEvent(new CustomEvent('toast', { detail: { type, message } }));

document.addEventListener('alpine:init', () => {
  const { Alpine } = window;

  Alpine.data('initPdp', () => ({
    init() {
      // Phones: the breadcrumb shows its end (the current page), as on the listing.
      const crumbs = this.$root.querySelector('[data-breadcrumb]');
      crumbs.scrollLeft = crumbs.scrollWidth;
    },

    // An option (bag size, pallet, shoe size) shows its price and re-prices the
    // Collect / Deliver panels (js/components/buy-box.js, 'pdp-option').
    onOption(event) {
      const radio = event.target;
      this.$root.querySelectorAll('[data-option-price]').forEach((price) => {
        price.hidden = price.dataset.optionPrice !== radio.value;
      });
      const legend = radio.closest('fieldset').querySelector('legend').textContent.trim();
      const label = /\d$/.test(radio.dataset.label)
        ? `${legend} ${radio.dataset.label}`
        : radio.dataset.label;
      const detail = {
        multiplier: Number(radio.dataset.multiplier) || 1,
        uom: radio.dataset.uom,
        label,
        // Door sizes: each has its own basket line.
        key: radio.dataset.key,
      };
      window.dispatchEvent(new CustomEvent('pdp-option', { detail }));
    },

    // PROTOTYPE: project lists aren't built.
    addToList() {
      toast('info', 'Project lists aren’t part of the prototype yet.');
    },

    async share() {
      const url = window.location.href;
      try {
        if (navigator.share) {
          await navigator.share({ title: document.title, url });
          return;
        }
        await navigator.clipboard.writeText(url);
        toast('success', 'Link copied.');
      } catch (error) {
        if (error?.name !== 'AbortError') toast('error', 'We couldn’t share this page.');
      }
    },
  }));

  Alpine.data('initGallery', () => ({
    init() {
      this.track = this.$root.querySelector('[data-gallery-track]');
      this.thumbs = [...this.$root.querySelectorAll('[data-slide]')];
    },

    go(event) {
      const index = Number(event.currentTarget.dataset.slide);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.track.scrollTo({
        left: index * this.track.clientWidth,
        behavior: reduce ? 'auto' : 'smooth',
      });
      this.mark(index);
    },

    onScroll() {
      cancelAnimationFrame(this.frame);
      this.frame = requestAnimationFrame(() =>
        this.mark(Math.round(this.track.scrollLeft / this.track.clientWidth)),
      );
    },

    mark(index) {
      this.thumbs.forEach((thumb, i) => thumb.setAttribute('aria-current', String(i === index)));
    },
  }));
});
