// All Categories – desktop mega menu (partials/site/mega-menu.njk). CSP-safe:
// the columns are painted from here (paint) rather than bound one by one.
// Cascading columns: categories → subcategories → their lists. Hover chooses
// after a short pause (so passing over rows on the way somewhere doesn't
// switch straight away); click chooses at once.
const HOVER_DELAY = 150; // ms

document.addEventListener('alpine:init', () => {
  window.Alpine.data('initMegaMenu', () => ({
    open: false,
    closed: true,
    cat: -1,
    sub: -1,
    timer: 0,

    init() {
      this.panel = this.$root.querySelector('[data-mega]');
      this.layer = this.$root.querySelector('[data-mega-layer]');
      this.onResize = () => this.place();
    },

    toggle() {
      if (this.open) this.close();
      else this.show();
    },

    show() {
      this.cat = -1;
      this.sub = -1;
      this.paint();
      this.place();
      this.open = true;
      this.closed = false;
      document.documentElement.classList.add('mega-open');
      window.addEventListener('resize', this.onResize);
      this.col(1).scrollTop = 0;
    },

    close(event) {
      if (!this.open) return;
      clearTimeout(this.timer);
      this.open = false;
      this.closed = true;
      document.documentElement.classList.remove('mega-open');
      window.removeEventListener('resize', this.onResize);
      // Escape from inside the menu: back to the button.
      if (event?.type === 'keydown' && this.panel.contains(document.activeElement))
        this.$refs.trigger.focus();
    },

    onOutside() {
      this.close();
    },

    // The scrim and the card start under the category row.
    place() {
      const nav = this.$root.closest('[data-category-nav]');
      const top = Math.max(0, nav.getBoundingClientRect().bottom);
      this.layer.style.setProperty('--mega-top', `${top}px`);
    },

    // --- choosing ----------------------------------------------------------
    chooseCat(event) {
      clearTimeout(this.timer);
      this.setCat(Number(event.currentTarget.dataset.cat));
    },

    chooseSub(event) {
      clearTimeout(this.timer);
      this.setSub(Number(event.currentTarget.dataset.sub));
    },

    hoverCat(event) {
      const i = Number(event.currentTarget.dataset.cat);
      this.later(() => this.setCat(i));
    },

    hoverSub(event) {
      const i = Number(event.currentTarget.dataset.sub);
      this.later(() => this.setSub(i));
    },

    // A subcategory without a list of its own (or "Shop all") closes column 3.
    hoverLeaf() {
      this.later(() => this.setSub(-1));
    },

    cancelHover() {
      clearTimeout(this.timer);
    },

    later(fn) {
      clearTimeout(this.timer);
      this.timer = setTimeout(fn, HOVER_DELAY);
    },

    setCat(i) {
      if (i === this.cat) return;
      this.cat = i;
      this.sub = -1;
      this.paint();
      this.col(2).scrollTop = 0;
    },

    setSub(i) {
      if (i === this.sub) return;
      this.sub = i;
      this.paint();
      this.col(3).scrollTop = 0;
    },

    col(n) {
      return this.panel.querySelector(`[data-mega-col="${n}"]`);
    },

    paint() {
      const { cat, sub } = this;
      this.col(1)
        .querySelectorAll('[data-cat]')
        .forEach((b, i) => b.setAttribute('aria-expanded', String(i === cat)));
      this.col(2).classList.toggle('hidden', cat < 0);
      this.col(2)
        .querySelectorAll('[data-mega-panel]')
        .forEach((p) => {
          p.hidden = p.dataset.megaPanel !== `cat-${cat}`;
        });
      this.col(2)
        .querySelector(`[data-mega-panel="cat-${cat}"]`)
        ?.querySelectorAll('[data-sub]')
        .forEach((b) => b.setAttribute('aria-expanded', String(Number(b.dataset.sub) === sub)));
      this.col(3).classList.toggle('hidden', sub < 0);
      this.col(3)
        .querySelectorAll('[data-mega-panel]')
        .forEach((p) => {
          p.hidden = p.dataset.megaPanel !== `sub-${cat}-${sub}`;
        });
    },

    // --- keyboard ----------------------------------------------------------
    // ↑ ↓ within a column; → / Enter on a row with a list opens it and moves
    // in; ← back to the row that opened this column.
    onKey(event) {
      const el = event.currentTarget;
      const column = el.closest('[data-mega-col]');
      const n = Number(column.dataset.megaCol);
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const items = [...column.querySelectorAll('a, button')].filter((x) => x.offsetParent);
        const k = items.indexOf(el) + (event.key === 'ArrowDown' ? 1 : -1);
        items[Math.min(items.length - 1, Math.max(0, k))]?.focus();
      } else if (
        el.tagName === 'BUTTON' &&
        (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ')
      ) {
        event.preventDefault();
        clearTimeout(this.timer);
        if ('cat' in el.dataset) this.setCat(Number(el.dataset.cat));
        else this.setSub(Number(el.dataset.sub));
        [...this.col(n + 1).querySelectorAll('a, button')].find((x) => x.offsetParent)?.focus();
      } else if (event.key === 'ArrowLeft' && n > 1) {
        event.preventDefault();
        this.col(n - 1)
          .querySelector('[aria-expanded="true"]')
          ?.focus();
      }
    },
  }));
});
