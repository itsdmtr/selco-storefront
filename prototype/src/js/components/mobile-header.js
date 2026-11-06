// Phone header (below 1024 px), after walmart.com on phones. CSP-safe.
//   initMenuButton   – opens the menu
//   initSiteMenu     – the full-screen menu (slides in from the left)
//   initPhoneBar     – header row: hides on scroll down, slides in on scroll up
//   initSearchButton – opens the full-screen search
//   initSearchSheet  – full-screen search: popular searches, suggestions
const MAX_SUGGESTIONS = 8;

/** Run `done` once the element's transition ends (at once if it has none). */
function afterTransition(el, done) {
  const ms = Math.max(
    ...getComputedStyle(el)
      .transitionDuration.split(',')
      .map((d) => parseFloat(d) * (d.trim().endsWith('ms') ? 1 : 1000)),
  );
  if (!ms) {
    done();
    return;
  }
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    el.removeEventListener('transitionend', onEnd);
    done();
  };
  const onEnd = (event) => {
    if (event.target === el) finish();
  };
  el.addEventListener('transitionend', onEnd);
  setTimeout(finish, ms + 50); // in case transitionend doesn't fire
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
      window.dispatchEvent(new CustomEvent('open-site-menu', { detail: { opener: this.$el } }));
    },
  }));

  // Mobile menu (Figma 11831:4569): slides in from the left and back out.
  // The slide is CSS (.site-menu, ease-out); closing waits for it to finish.
  Alpine.data('initSiteMenu', () => ({
    open(event) {
      // Safari doesn't focus a clicked button, so remember it for onClose.
      this.opener = event.detail?.opener ?? null;
      const dialog = this.$refs.dialog;
      this.setLevel(1);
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
      this.setLevel(1); // next time it opens at the top level
      this.opener?.focus();
    },

    // --- levels (1 menu, 2 Building Materials, 3 a section) ---------------
    setLevel(level) {
      this.$refs.dialog.dataset.level = String(level);
    },

    /** Focus the first control of a level's visible part (its back button). */
    focusLevel(level) {
      const panel = this.$root.querySelector(`[data-panel="${level}"]`);
      const scope = panel.querySelector('[data-section-group]:not([hidden])') ?? panel;
      // preventScroll: the level is still sliding in; scrolling to it would
      // shift the whole menu sideways.
      scope.querySelector('[data-menu-back]')?.focus({ preventScroll: true });
    },

    // PROTOTYPE: every category opens Building Materials (as designed).
    openCategory(event) {
      this.categoryButton = event.currentTarget;
      this.setLevel(2);
      this.focusLevel(2);
    },

    openSection(event) {
      this.sectionButton = event.currentTarget;
      const index = event.currentTarget.dataset.section;
      this.$root.querySelectorAll('[data-section-group]').forEach((group) => {
        group.hidden = group.dataset.sectionGroup !== index;
      });
      this.setLevel(3);
      this.focusLevel(3);
    },

    back() {
      const level = Number(this.$refs.dialog.dataset.level);
      this.setLevel(level - 1);
      (level === 3 ? this.sectionButton : this.categoryButton)?.focus({ preventScroll: true });
    },
  }));

  // Phone header row: scrolls away with the page; scrolling up slides it
  // back in from the top (.phone-bar, ease-out); at the top of the page it
  // settles back into its place. Below 1024 px only.
  Alpine.data('initPhoneBar', () => ({
    init() {
      this.bar = this.$root.querySelector('[data-phone-bar]');
      this.lastY = window.scrollY;
      this.phone = window.matchMedia('(max-width: 63.99rem)');
      let queued = false;
      window.addEventListener(
        'scroll',
        () => {
          if (queued) return;
          queued = true;
          requestAnimationFrame(() => {
            queued = false;
            this.update();
          });
        },
        { passive: true },
      );
    },

    setState(state, instant = false) {
      if (this.bar.dataset.state === state) return;
      if (instant) this.bar.style.transition = 'none';
      this.bar.dataset.state = state;
      if (instant) {
        void this.bar.offsetHeight; // apply without animating
        this.bar.style.transition = '';
      }
    },

    update() {
      const y = window.scrollY;
      const dy = y - this.lastY;
      this.lastY = y;
      const top = this.$root.getBoundingClientRect().top + y; // slot's place on the page
      const below = y > top + this.$root.offsetHeight; // the slot is off screen
      if (!this.phone.matches || y <= top) {
        this.setState('static', true);
        return;
      }
      if (Math.abs(dy) < 4) return;
      const state = this.bar.dataset.state;
      if (dy > 0) {
        if (state !== 'static') this.setState('hidden');
        else if (below) this.setState('hidden', true);
      } else if (state !== 'static' || below) {
        if (state === 'static') this.setState('hidden', true);
        this.setState('shown');
      }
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
