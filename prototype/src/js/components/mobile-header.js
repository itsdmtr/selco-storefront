// Phone header (below 1024 px), after walmart.com on phones. CSP-safe.
//   initMenuButton   – opens the menu (data-level="categories" opens it there)
//   initSiteMenu     – the menu drawer and its two levels
//   initSearchButton – opens the full-screen search
//   initSearchSheet  – full-screen search: popular searches, suggestions
const MAX_SUGGESTIONS = 8;

/** Focus an element once x-show has revealed it (WebKit can lag a frame). */
function focusWhenShown(find, tries = 15) {
  const el = find();
  if ((el && el.getClientRects().length > 0) || tries === 0) {
    el?.focus();
    return;
  }
  requestAnimationFrame(() => focusWhenShown(find, tries - 1));
}

/** Split a label around the first match so the typed part can stay regular. */
function parts(label, query) {
  const at = label.toLowerCase().indexOf(query.toLowerCase());
  if (at < 0) return null;
  return {
    pre: label.slice(0, at),
    hit: label.slice(at, at + query.length),
    post: label.slice(at + query.length),
    starts: at === 0,
  };
}

document.addEventListener('alpine:init', () => {
  const { Alpine } = window;

  Alpine.data('initMenuButton', () => ({
    open() {
      const level = this.$el.dataset.level || 'main';
      window.dispatchEvent(
        new CustomEvent('open-site-menu', { detail: { level, opener: this.$el } }),
      );
    },
  }));

  Alpine.data('initSiteMenu', () => ({
    level: 'main',
    isMain: true,
    isCategories: false,

    open(event) {
      // Safari doesn't focus a clicked button, so remember it for onClose.
      this.opener = event.detail?.opener ?? null;
      this.setLevel(event.detail?.level ?? 'main');
      if (!this.$refs.dialog.open) this.$refs.dialog.showModal();
      if (this.isCategories) focusWhenShown(() => this.$refs.back);
    },

    close() {
      this.$refs.dialog.close();
    },

    onBackdropClick(event) {
      if (event.target === this.$refs.dialog) this.close();
    },

    onClose() {
      this.opener?.focus();
    },

    setLevel(level) {
      this.level = level;
      this.isMain = level === 'main';
      this.isCategories = level === 'categories';
    },

    showCategories() {
      this.setLevel('categories');
      focusWhenShown(() => this.$refs.back);
    },

    showMain() {
      this.setLevel('main');
      focusWhenShown(() => this.$root.querySelector('[data-menu-categories]'));
    },
  }));

  Alpine.data('initSearchButton', () => ({
    open() {
      window.dispatchEvent(new CustomEvent('open-site-search', { detail: { opener: this.$el } }));
    },
  }));

  Alpine.data('initSearchSheet', () => ({
    query: '',
    hasQuery: false,
    noQuery: true,
    expanded: false,
    noMatches: false,
    shown: [],
    active: -1,
    activeId: null,
    status: '',

    init() {
      this.items = JSON.parse(this.$root.dataset.suggestions).map((s, i) => ({ ...s, i }));
    },

    open(event) {
      this.opener = event.detail?.opener ?? null;
      if (!this.$refs.dialog.open) this.$refs.dialog.showModal();
      this.$refs.input.focus();
    },

    close() {
      this.$refs.dialog.close();
    },

    onClose() {
      this.set('');
      this.opener?.focus();
    },

    onInput(event) {
      this.set(event.target.value);
    },

    clear() {
      this.set('');
      this.$refs.input.focus();
    },

    /** Arrow: copy a suggestion into the field and keep typing. */
    fill(event) {
      this.set(event.currentTarget.dataset.label);
      this.$refs.input.focus();
    },

    onKeydown(event) {
      const n = this.shown.length;
      if (event.key === 'ArrowDown' && n) {
        event.preventDefault();
        this.highlight((this.active + 1) % n);
      } else if (event.key === 'ArrowUp' && n) {
        event.preventDefault();
        this.highlight(this.active <= 0 ? n - 1 : this.active - 1);
      } else if (event.key === 'Enter' && this.active >= 0) {
        event.preventDefault();
        window.location.assign(this.shown[this.active].href);
      }
    },

    onSubmit(event) {
      if (!this.query.trim()) event.preventDefault();
    },

    set(value) {
      this.query = value;
      const q = value.trim();
      this.hasQuery = q.length > 0;
      this.noQuery = !this.hasQuery;
      this.active = -1;
      this.activeId = null;
      const matches = q
        ? this.items
            .map((s) => ({ s, p: parts(s.label, q) }))
            .filter((m) => m.p)
            .sort((a, b) => Number(b.p.starts) - Number(a.p.starts))
            .slice(0, MAX_SUGGESTIONS)
        : [];
      this.shown = matches.map(({ s, p }, k) => ({
        id: `site-search-option-${k}`,
        label: s.label,
        href: s.href,
        img: s.img ?? '',
        hasImg: Boolean(s.img),
        noImg: !s.img,
        pre: p.pre,
        hit: p.hit,
        post: p.post,
        fillLabel: `Fill in: ${s.label}`,
        selected: 'false',
        rowClass: '',
      }));
      this.expanded = this.shown.length > 0;
      this.noMatches = this.hasQuery && !this.expanded;
      this.status = this.hasQuery
        ? `${this.shown.length} ${this.shown.length === 1 ? 'suggestion' : 'suggestions'}`
        : '';
    },

    highlight(k) {
      this.active = k;
      this.activeId = this.shown[k].id;
      this.shown = this.shown.map((s, i) => ({
        ...s,
        selected: i === k ? 'true' : 'false',
        rowClass: i === k ? 'bg-brand-subtle' : '',
      }));
    },
  }));
});
