// Product listing (Figma 11822:9577 / 11844:9216). CSP-safe.
//   initPlp         – chips from ticked filters, sorting, Sort & Filter panel
//   initFilterGroup – a filter group that opens and closes (ease-out)
// PROTOTYPE: filters don't narrow the products yet; sorting reorders them.
import { afterTransition } from '../after-transition.js';

const SORTS = {
  'Price: low to high': (a, b) => a.dataset.price - b.dataset.price,
  'Price: high to low': (a, b) => b.dataset.price - a.dataset.price,
  'Customer rating': (a, b) => b.dataset.rating - a.dataset.rating,
  'Name: A to Z': (a, b) => a.dataset.name.localeCompare(b.dataset.name),
};
const byIndex = (a, b) => a.dataset.index - b.dataset.index;

function el(tag, attrs = {}, text = '') {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  if (text) node.textContent = text;
  return node;
}

document.addEventListener('alpine:init', () => {
  const { Alpine } = window;

  Alpine.data('initPlp', () => ({
    init() {
      this.filters = this.$root.querySelector('[data-plp-filters]');
      this.chips = this.$root.querySelector('[data-chips]');
      this.renderChips();
      this.filters.addEventListener('change', (event) => {
        if (event.target.matches('.checkbox')) this.renderChips();
      });
      this.chips.addEventListener('click', (event) => this.onChipClick(event));
      // Phones: the breadcrumb shows its end (the current page), as designed.
      const crumbs = this.$root.querySelector('[data-breadcrumb]');
      crumbs.scrollLeft = crumbs.scrollWidth;
    },

    // --- active filters ---------------------------------------------------
    boxes() {
      return [...this.filters.querySelectorAll('.checkbox')];
    },

    renderChips() {
      const ticked = this.boxes().filter((b) => b.checked);
      this.chips.replaceChildren(
        ...ticked.map((box) => {
          const label = `${box.dataset.group}: ${box.value}`;
          const li = el('li', {
            class:
              'flex items-center gap-1 rounded-[6px] bg-filter-chip py-2 pr-2 pl-3 text-sm leading-5',
          });
          // Two tones as in Figma: the filter name lighter, the chosen value darker
          // (slate-700). The name uses slate-600, not the design's slate-500, which
          // is 3.9:1 on the chip – under 4.5:1.
          const text = el('span');
          text.append(
            el('span', { class: 'text-modal-text' }, `${box.dataset.group}: `),
            el('span', { class: 'text-ink-secondary' }, box.value),
          );
          li.append(text);
          const remove = el('button', {
            type: 'button',
            class:
              'inline-flex size-6 shrink-0 -my-1 items-center justify-center rounded-sm text-modal-text hover:text-ink-strong',
            'data-remove': `${box.dataset.group}|${box.value}`,
            'aria-label': `Remove filter: ${label}`,
          });
          remove.innerHTML =
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
          li.append(remove);
          return li;
        }),
      );
      if (ticked.length) {
        const li = el('li');
        li.append(
          el(
            'button',
            {
              type: 'button',
              class:
                'inline-flex min-h-9 items-center px-3 text-sm leading-5 text-link underline-offset-4 hover:underline',
              'data-clear': '',
            },
            'Clear all',
          ),
        );
        this.chips.append(li);
      }
      this.$root.querySelector('[data-no-filters]').hidden = ticked.length > 0;
    },

    onChipClick(event) {
      const remove = event.target.closest('[data-remove]');
      if (remove) {
        const [group, value] = remove.dataset.remove.split('|');
        const box = this.boxes().find((b) => b.dataset.group === group && b.value === value);
        if (box) box.checked = false;
        this.renderChips();
        // Keep focus in the chip list (the removed chip is gone).
        (this.chips.querySelector('button') ?? this.filters.querySelector('button'))?.focus();
      } else if (event.target.closest('[data-clear]')) {
        this.boxes().forEach((b) => {
          b.checked = false;
        });
        this.renderChips();
        this.filters.querySelector('button')?.focus();
      }
    },

    // --- sorting ----------------------------------------------------------
    onSort(event) {
      const value = event.target.value;
      this.$root.querySelectorAll('[data-sort]').forEach((s) => {
        s.value = value;
      });
      const grid = this.$root.querySelector('[data-plp-grid]');
      const items = [...grid.children].sort(SORTS[value] ?? byIndex);
      grid.append(...items);
    },

    // --- Sort & Filter panel (below 1024 px) -------------------------------
    openFilters(event) {
      this.opener = event.currentTarget;
      const dialog = this.$refs.filterDialog;
      // The one set of filters moves into the panel, so its ticks carry over.
      this.$root.querySelector('[data-filters-dialog-slot]').append(this.filters);
      dialog.showModal();
      this.$refs.filterClose.focus();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          dialog.dataset.state = 'open';
        }),
      );
    },

    closeFilters() {
      const dialog = this.$refs.filterDialog;
      if (!dialog.open || dialog.dataset.state === 'closing') return;
      dialog.dataset.state = 'closing';
      afterTransition(dialog, () => dialog.close());
    },

    onFilterCancel(event) {
      event.preventDefault();
      this.closeFilters();
    },

    onFilterClose() {
      this.$refs.filterDialog.dataset.state = 'closed';
      this.$root.querySelector('[data-filters-slot]').append(this.filters);
      this.opener?.focus();
    },
  }));

  Alpine.data('initFilterGroup', () => ({
    expanded: true,
    chevronClass: '',
    panelClass: '',
    moreShown: 'false',
    moreLabel: 'Show all',

    init() {
      this.set(this.$root.dataset.open === 'true');
      this.$root.querySelector('.filter-panel')?.removeAttribute('data-closed');
    },

    set(open) {
      this.expanded = open;
      this.chevronClass = open ? 'rotate-180' : '';
      this.panelClass = open ? '' : 'is-closed';
    },

    toggle() {
      this.set(!this.expanded);
    },

    toggleMore() {
      const show = this.moreShown !== 'true';
      this.$root
        .querySelectorAll('[data-more]')
        .forEach((li) => li.classList.toggle('hidden', !show));
      this.moreShown = show ? 'true' : 'false';
      this.moreLabel = show ? 'Show less' : 'Show all';
    },
  }));
});
