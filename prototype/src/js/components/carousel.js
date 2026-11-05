// Scrolling card row with previous / next buttons (homepage "New Offers").
// CSP-safe: methods and plain flags only. Buttons scroll by one card; the
// row also scrolls by touch, trackpad and keyboard (focus moves into view).
document.addEventListener('alpine:init', () => {
  window.Alpine.data('initCarousel', () => ({
    atStart: true,
    atEnd: false,

    init() {
      this.sync();
      window.addEventListener('resize', () => this.sync(), { passive: true });
    },

    step() {
      const track = this.$refs.track;
      const card = track.firstElementChild;
      if (!card) return track.clientWidth;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card.getBoundingClientRect().width + gap;
    },

    scrollByCards(direction) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.$refs.track.scrollBy({
        left: direction * this.step(),
        behavior: reduce ? 'auto' : 'smooth',
      });
    },

    prev() {
      this.scrollByCards(-1);
    },

    next() {
      this.scrollByCards(1);
    },

    sync() {
      const t = this.$refs.track;
      this.atStart = t.scrollLeft <= 1;
      this.atEnd = t.scrollLeft + t.clientWidth >= t.scrollWidth - 1;
    },
  }));
});
