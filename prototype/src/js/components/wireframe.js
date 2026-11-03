// Wireframe helpers (CSP-safe): notes toggle and the mobile/desktop viewer.
const KEY = 'selco-wf-notes';

const readNotes = () => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
};

document.addEventListener('alpine:init', () => {
  window.Alpine.data('initNotesToggle', () => ({
    on: true,
    label: 'Hide notes',

    init() {
      this.on = readNotes();
      this.apply();
    },

    toggle() {
      this.on = !this.on;
      try {
        localStorage.setItem(KEY, this.on ? 'on' : 'off');
      } catch {
        /* storage unavailable – toggle still works for this page */
      }
      this.apply();
    },

    apply() {
      document.documentElement.dataset.notes = this.on ? 'on' : 'off';
      this.label = this.on ? 'Hide notes' : 'Show notes';
    },
  }));

  window.Alpine.data('initViewer', () => ({
    src: '/wireframes/homepage.html',

    init() {
      const page = new URLSearchParams(window.location.search).get('page');
      if (page && /^[a-z-]+$/.test(page)) this.src = `/wireframes/${page}.html`;
    },

    choose(event) {
      this.src = event.target.value;
    },
  }));
});
