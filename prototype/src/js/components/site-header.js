// Site header behaviour (real prototype, Figma homepage 11790:97). CSP-safe.
//   initAnnouncement – dismissible announcement bar, remembered on this device
//   initVatToggle    – EX / INC switch (parity PS-GLB-10); broadcasts `vat-mode`
const VAT_KEY = 'selco-vat-mode';
const ANNOUNCEMENT_KEY = 'selco-announcement-dismissed';

function read(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // storage blocked – fall back to defaults
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // storage blocked – the choice lasts for this page only
  }
}

document.addEventListener('alpine:init', () => {
  const { Alpine } = window;

  Alpine.data('initAnnouncement', () => ({
    open: true,

    init() {
      const id = this.$el.dataset.announcementId;
      this.open = read(ANNOUNCEMENT_KEY) !== id;
    },

    dismiss() {
      // $root: called from the close button, where $el is the button.
      write(ANNOUNCEMENT_KEY, this.$root.dataset.announcementId);
      this.open = false;
      // Focus would otherwise drop to <body>; move it to the next landmark.
      document.getElementById('site-header')?.focus();
    },
  }));

  Alpine.data('initVatToggle', () => ({
    incVat: false,
    knobClass: '',

    init() {
      // Figma default: EX (knob left). ASSUMPTION: same default for everyone
      // until Selco confirms whether DIY should default to INC.
      this.set(read(VAT_KEY) === 'inc');
    },

    toggle() {
      this.set(!this.incVat);
      write(VAT_KEY, this.incVat ? 'inc' : 'ex');
    },

    // Another switch (desktop bar or mobile menu) changed the mode.
    onVatMode(event) {
      const inc = event.detail.mode === 'inc';
      if (inc === this.incVat) return;
      this.incVat = inc;
      this.knobClass = inc ? 'translate-x-(--vat-knob)' : '';
    },

    set(inc) {
      this.incVat = inc;
      this.knobClass = inc ? 'translate-x-(--vat-knob)' : '';
      document.documentElement.dataset.vatMode = inc ? 'inc' : 'ex';
      window.dispatchEvent(new CustomEvent('vat-mode', { detail: { mode: inc ? 'inc' : 'ex' } }));
    },
  }));
});

// Review aid: ?grid shows the 12-column layout grid overlay.
if (new URLSearchParams(window.location.search).has('grid')) {
  document.documentElement.classList.add('show-grid');
}
