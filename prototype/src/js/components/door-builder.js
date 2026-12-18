// Door builder (site/door-builder.html) – CONCEPT PROTOTYPE, see
// docs/door-builder/. Every choice goes through lib/door-builder/rules.ts;
// this file only keeps the choices and turns rule results into plain
// properties for the templates (CSP Alpine: no getters, no inline logic).
// Nothing is sent anywhere. The parts list's Collect / Deliver buttons put
// every part into the prototype's basket (js/basket-store.js).
import { formatPrice } from '../../lib/format.ts';
import { addVat } from '../../lib/vat.ts';
import { add as addToBasket } from '../basket-store.js';
import { savedChoice } from '../location-store.js';
import {
  DATA,
  WALL_LABELS,
  chosenSize,
  emptyJob,
  findDoor,
  findPack,
  fireOptions,
  functionOptions,
  handleOptions,
  hingeOptions,
  latchOptions,
  liningOptions,
  packOptions,
  r10Mechanism,
  r13PackEffect,
  r15JigtechTurnSet,
  r19FireKit,
  r1DoorType,
  r21PackMaths,
  partsFor,
  r9HingePads,
  sizeOptions,
  stepsFor,
  summarise,
} from '../../lib/door-builder/rules.ts';

// Product photos captured with the data (16/12/2026), one per product id.
// Imported here, not from public/, so they ship only with this page.
const PHOTOS = Object.fromEntries(
  Object.entries(
    import.meta.glob('../../assets/door-builder/*.jpg', {
      eager: true,
      query: '?url',
      import: 'default',
    }),
  ).map(([path, url]) => [path.split('/').pop().replace('.jpg', ''), url]),
);
const photo = (id) => PHOTOS[id] ?? '';

// Choices in flow order: changing one clears every choice after it.
const ORDER = [
  'doorType',
  'doorId',
  'sizeIndex',
  'wall',
  'liningId',
  'sealId',
  'doorFunction',
  'route',
  'packId',
  'latchId',
  'handleId',
  'hingeId',
  'closerId',
];
const NUMERIC = ['sizeIndex', 'hingesPerDoor'];
const MAX_DOORS = 99;

const STEP_LABELS = {
  job: 'Job',
  door: 'Door',
  lining: 'Lining',
  function: 'Function',
  summary: 'Parts list',
};

const DOOR_TYPES = [
  { value: 'internal', label: 'Internal', hint: 'A standard internal door.' },
  { value: 'fire', label: 'Fire door (FD30)', hint: 'An internal 30-minute fire door.' },
  { value: 'external', label: 'External', hint: 'A door to the outside.' },
];
const FUNCTIONS = {
  passage: { label: 'Passage', hint: 'Latch only – for most rooms.' },
  bathroom: { label: 'Bathroom', hint: 'Privacy lock with emergency release.' },
  lockable: { label: 'Lockable', hint: 'Key-operated mortice lock.' },
};

const ADD_DELAY_MS = 700; // as the product page's buy box
// Where a missing choice is flagged: data-missing on the section (steps.njk).
const MISSING_KEYS = [
  'doorType',
  'door',
  'size',
  'wall',
  'lining',
  'seal',
  'function',
  'route',
  'pack',
  'latch',
  'handle',
  'hinges',
];
const noErrors = () => Object.fromEntries(MISSING_KEYS.map((k) => [k, '']));
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const toast = (type, message) =>
  window.dispatchEvent(new CustomEvent('toast', { detail: { type, message } }));

const money = (exVat) => ({ exText: formatPrice(exVat), incText: formatPrice(addVat(exVat)) });

const noteView = (n, i) => ({ key: `${n.ruleId}-${i}`, ...n, ruleText: `Rule ${n.ruleId}` });

/**
 * Rule notes for one place on the page. What we couldn't confirm stays in
 * view; how the options were matched (supplier, guidance, worked out) sits
 * in a closed "How we matched these" so it doesn't compete with the choices.
 */
function notesView(list) {
  const all = list.map(noteView);
  const gaps = all.filter((n) => n.basis === 'data-gap');
  const basis = all.filter((n) => n.basis !== 'data-gap');
  return {
    gaps,
    basis,
    hasGaps: gaps.length > 0,
    hasBasis: basis.length > 0,
    any: all.length > 0,
    summary: `How we matched these (${basis.length} rule${basis.length === 1 ? '' : 's'})`,
  };
}

/** A product as a choice card shows it. */
function productView(p, selectedId, extra = {}) {
  const sourceNote =
    p.source === 'listing' ? 'Only name, price and link known (category listing)' : '';
  return {
    id: p.id,
    name: p.name,
    brand: p.brand ?? '',
    code: p.code ? `Code ${p.code}` : '',
    // One quiet line: brand and code.
    meta: [p.brand, p.code ? `Code ${p.code}` : ''].filter(Boolean).join(' · '),
    ...money(p.priceExVat),
    from: p.priceIsFrom === true,
    url: p.url,
    img: photo(p.id),
    hasImg: photo(p.id) !== '',
    sizeUnconfirmed: false,
    supplier: p.source === 'product-page',
    sourceNote,
    hasSourceNote: sourceNote !== '',
    flags: p.flags ?? [],
    hasFlags: (p.flags ?? []).length > 0,
    detail: '',
    hasDetail: false,
    pageNote: (p.notes ?? '').replace(/^Page: /, ''),
    // Notes starting "Page:" quote the product page; the rest are from data capture.
    pageNoteLabel: (p.notes ?? '').startsWith('Page:')
      ? 'From the product page:'
      : 'Note from data capture:',
    hasPageNote: !!p.notes,
    branchOnly: p.buyOnline === false,
    selected: p.id === selectedId,
    ...extra,
  };
}

/** What the hinge section adds to the per-door number: the pack's share, or the number when it can't be changed. */
function hingeText(o) {
  if (o.fromPack && o.unitsPerDoor === 0)
    return `The pack includes all ${o.perDoor} hinges each door needs.`;
  if (o.fromPack)
    return `The pack has ${o.fromPack} hinges per door, so choose ${o.unitsPerDoor} more.`;
  if (o.perDoorOptions.length > 1) return '';
  return `${o.perDoor} hinges per door.`;
}

document.addEventListener('alpine:init', () => {
  window.Alpine.data('initDoorBuilder', () => ({
    job: emptyJob(),
    stepId: 'job',
    steps: [],
    stepNumber: 1,
    stepCount: 1,
    stepTitle: '',
    stepHeading: '',
    isFirst: true,
    notFirst: false,
    isSummary: false,
    notSummary: true,
    canContinue: false,
    // Missing choices on this screen, in page order: [key, message].
    missing: [],
    // Shown under a section once Continue found it empty (steps.njk missingNote).
    err: noErrors(),
    flagged: [],
    show: {},
    sec: {},
    mainClass: 'lg:col-span-8',
    continueText: 'Continue',

    // Step views
    doorTypes: [],
    doorCount: 1,
    countAtMin: true,
    countAtMax: false,
    countStatus: '',
    doors: [],
    doorNotes: notesView([]),
    hasDoor: false,
    sizes: [],
    sizeWarnings: [],
    hasSizeWarnings: false,
    doorFlags: [],
    hasDoorFlags: false,
    lining: {},
    functions: [],
    functionNotes: notesView([]),
    routes: [],
    showPacks: false,
    packs: {},
    latch: {},
    handle: {},
    hinges: {},
    fire: {},
    summary: {},
    confirmation: '',
    hasConfirmation: false,
    // Parts list: Collect / Deliver (c / d), as the product page's buy box.
    fulfil: {
      branch: '',
      postcode: '',
      itemsText: '',
      cLabel: '',
      dLabel: '',
      cBusy: false,
      dBusy: false,
      cAdded: false,
      dAdded: false,
      cAddedText: '',
      dAddedText: '',
    },

    init() {
      // The customer's location; "your branch" / "your postcode" until they
      // choose one (as localise in location-store.js).
      const saved = savedChoice();
      this.fulfil.branch = saved?.branch ?? 'your branch';
      this.fulfil.postcode = saved?.postcode ?? 'your postcode';
      window.addEventListener('location-change', (event) => {
        this.fulfil.branch = event.detail.branch;
        this.fulfil.postcode = event.detail.postcode;
        this.resetAdded();
        this.render();
      });
      this.render();
    },

    // ── Events ──────────────────────────────────────────────────────────────

    /** Any choice input: data-field names the job field, value the choice. */
    choose(event) {
      const field = event.target.dataset.field;
      const raw = event.target.value;
      const value = NUMERIC.includes(field) ? Number(raw) : raw;
      if (field === 'hingesPerDoor') {
        this.job.hingesPerDoor = value;
      } else {
        const at = ORDER.indexOf(field);
        for (const f of ORDER.slice(at + 1)) this.job[f] = null;
        this.job[field] = value;
      }
      this.confirmation = '';
      this.resetAdded();
      this.render();
    },

    incCount() {
      this.setCount(this.job.doorCount + 1);
    },

    decCount() {
      this.setCount(this.job.doorCount - 1);
    },

    onCount(event) {
      const n = Number.parseInt(event.target.value, 10);
      if (Number.isNaN(n)) {
        // Put the current count back in the field.
        event.target.value = String(this.job.doorCount);
        return;
      }
      this.setCount(n);
      event.target.value = String(this.job.doorCount);
    },

    /** Every part's quantity follows the door count (summarise), so the set stays complete. */
    setCount(n) {
      const before = this.job.doorCount;
      this.job.doorCount = Math.min(MAX_DOORS, Math.max(1, n));
      this.countStatus =
        this.job.doorCount === before
          ? ''
          : `Parts list updated for ${this.job.doorCount} door${this.job.doorCount === 1 ? '' : 's'}.`;
      if (this.job.doorCount !== before) this.resetAdded();
      this.render();
    },

    next() {
      if (!this.canContinue) {
        this.flagMissing();
        return;
      }
      const ids = stepsFor();
      this.goTo(ids[ids.indexOf(this.stepId) + 1]);
    },

    back() {
      const ids = stepsFor();
      this.goTo(ids[ids.indexOf(this.stepId) - 1]);
    },

    /** Step list links: only steps already reached. */
    jump(event) {
      this.goTo(event.currentTarget.dataset.step);
    },

    /** Take the customer to the first empty choice on this screen and say what's needed there. */
    flagMissing() {
      const [key] = this.missing[0];
      this.flagged = [...new Set([...this.flagged, key])];
      this.validate();
      this.$nextTick(() => {
        const section = this.$root.querySelector(`[data-missing="${key}"]`);
        if (!section) return;
        section.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' });
        // Focus the first choice, so the next key press picks one; the group is described by the message.
        const input = section.querySelector('input:not([disabled])');
        (input ?? section).focus({ preventScroll: true });
      });
    },

    goTo(id) {
      if (!id) return;
      this.stepId = id;
      this.flagged = [];
      this.confirmation = '';
      this.render();
      this.$nextTick(() => this.$refs.heading?.focus());
    },

    restart() {
      this.job = emptyJob();
      this.goTo('job');
    },

    resetAdded() {
      Object.assign(this.fulfil, { cAdded: false, dAdded: false, cAddedText: '', dAddedText: '' });
    },

    /**
     * Collect / Deliver: every part goes into the basket for that method, at
     * the captured price. ASSUMPTION: the door data has no stock, so the
     * lines carry none (the basket doesn't limit them); live, stock comes
     * from the branch like any product.
     */
    addAll(event) {
      const method = event.currentTarget.dataset.method;
      const k = method === 'collection' ? 'c' : 'd';
      if (this.fulfil[`${k}Busy`] || !this.summary.basket) return;
      this.fulfil[`${k}Busy`] = true;
      this.fulfil[`${k}Added`] = false;
      this.renderFulfil();
      setTimeout(() => {
        const s = summarise(this.job);
        for (const l of s.lines) {
          const terms = { can: true, exVat: l.unitExVat, stock: null };
          addToBasket(
            {
              productId: `door-builder-${l.id}`,
              sku: l.code ?? '',
              name: l.name,
              img: photo(l.id) || null,
              href: l.url,
              uom: 'each',
              collection: terms,
              delivery: terms,
            },
            method,
            l.qty,
          );
        }
        const items = s.lines.reduce((n, l) => n + l.qty, 0);
        const where =
          method === 'collection'
            ? `for collection from ${this.fulfil.branch}`
            : `for delivery to ${this.fulfil.postcode}`;
        this.fulfil[`${k}Busy`] = false;
        this.fulfil[`${k}Added`] = true;
        this.fulfil[`${k}AddedText`] = `Added ${items} items ${where}.`;
        this.renderFulfil();
      }, ADD_DELAY_MS);
    },

    openBasket() {
      window.dispatchEvent(new CustomEvent('mini-basket-open'));
    },

    // PROTOTYPE: project lists aren't built (same message as the product page).
    addToList() {
      toast('info', 'Project lists aren’t part of the prototype yet.');
    },

    /**
     * Share the parts list as text. The builder's choices aren't in the page
     * address, so a link alone would open an empty builder.
     */
    async share() {
      const s = summarise(this.job);
      const text = [
        `Door parts list (${this.job.doorCount} door${this.job.doorCount === 1 ? '' : 's'})`,
        ...s.lines.map(
          (l) =>
            `${l.qty} × ${l.name}${l.code ? ` (code ${l.code})` : ''}: ${formatPrice(l.lineExVat)} ex. VAT`,
        ),
        `Total: ${formatPrice(s.totalExVat)} ex. VAT, ${formatPrice(s.totalIncVat)} inc. VAT`,
        'Concept prototype: prices may be out of date.',
      ].join('\n');
      try {
        if (navigator.share) {
          await navigator.share({ title: 'Door parts list', text });
          return;
        }
        await navigator.clipboard.writeText(text);
        toast('success', 'Parts list copied.');
      } catch (error) {
        if (error?.name !== 'AbortError') toast('error', 'We couldn’t share this list.');
      }
    },

    sendToBranch() {
      this.confirmation =
        'Prototype: in the live site this list would go to your branch for a quote. Nothing has been sent.';
      this.render();
    },

    // ── Rendering: rule results → plain properties ──────────────────────────

    render() {
      const job = this.job;
      this.applyDefaults();
      const ids = stepsFor();
      const at = ids.indexOf(this.stepId);
      this.steps = ids.map((id, i) => ({
        id,
        n: i + 1,
        label: id === 'lining' && job.doorType === 'external' ? 'Frame' : STEP_LABELS[id],
        current: i === at,
        reached: i < at,
        notReached: i >= at,
        state: i === at ? 'current' : i < at ? 'reached' : 'upcoming',
        ariaCurrent: i === at ? 'step' : 'false',
      }));
      this.stepNumber = at + 1;
      this.stepCount = ids.length;
      this.stepTitle = this.steps[at].label;
      this.stepHeading = `Step ${at + 1} of ${ids.length}: ${this.steps[at].label}`;
      this.isFirst = at === 0;
      this.notFirst = at !== 0;
      this.isSummary = this.stepId === 'summary';
      this.notSummary = !this.isSummary;
      // The parts list is the summary, so the running summary panel steps aside.
      this.mainClass = this.isSummary ? 'lg:col-span-12' : 'lg:col-span-8';
      this.show = Object.fromEntries(Object.keys(STEP_LABELS).map((k) => [k, k === this.stepId]));
      this.continueText = ids[at + 1] === 'summary' ? 'See parts list' : 'Continue';
      this.renderSections();
      this.doorCount = job.doorCount;
      this.countAtMin = job.doorCount <= 1;
      this.countAtMax = job.doorCount >= MAX_DOORS;
      this.hasConfirmation = this.confirmation !== '';

      this.renderJob();
      this.renderDoor();
      this.renderLining();
      this.renderFunction();
      this.renderRoute();
      this.renderLatch();
      this.renderHandle();
      this.renderHinges();
      this.renderFire();
      this.renderSummary();
      this.validate();
    },

    /**
     * Which parts sections show, and where: hardware on the Function screen,
     * once the function (and pack, if any) is chosen; fire strips on the
     * Lining screen once a lining is chosen; the closer last on Function.
     */
    renderSections() {
      const job = this.job;
      const parts = partsFor(job);
      const fnChosen = !!job.doorFunction;
      const routeDone = job.route === 'parts' || (job.route === 'pack' && !!job.packId);
      const hardware = fnChosen && routeDone;
      const fire = parts.includes('fire');
      this.sec = {
        parts,
        route: fnChosen && parts.includes('route'),
        latch: hardware && parts.includes('latch'),
        handle: hardware && parts.includes('handle'),
        hinges: hardware && parts.includes('hinges'),
        strips: fire && job.liningId !== null,
        closer: fire && hardware && fireOptions(job).closerStep,
        kitCloser: fire && hardware && !fireOptions(job).closerStep,
      };
    },

    /** Pre-selections the rules ask for (R4b) and the defaults of optional steps. */
    applyDefaults() {
      const job = this.job;
      if (job.liningId === null && job.doorId && job.sizeIndex !== null) {
        const o = liningOptions(job);
        if (o.preselectedId && (!o.asksWall || job.wall)) job.liningId = o.preselectedId;
      }
      const packs = packOptions(job);
      if (job.doorFunction && !packs.confirmed.length && !packs.unconfirmed.length)
        job.route = 'parts';
      if (job.closerId === null && job.doorType === 'fire') job.closerId = 'none';
    },

    renderJob() {
      this.doorTypes = DOOR_TYPES.map((t) => ({
        ...t,
        id: `db-type-${t.value}`,
        selected: this.job.doorType === t.value,
      }));
    },

    renderDoor() {
      const job = this.job;
      if (!job.doorType) {
        this.doors = [];
        return;
      }
      const r1 = r1DoorType(job.doorType);
      this.doorNotes = notesView(r1.notes);
      this.doors = r1.items.map((d) =>
        productView(d, job.doorId, {
          detail: [d.finish, d.construction].filter(Boolean).join(' · '),
          hasDetail: true,
        }),
      );
      const door = findDoor(job.doorId);
      this.hasDoor = !!door;
      this.doorFlags = door?.flags ?? [];
      this.hasDoorFlags = this.doorFlags.length > 0;
      const sizes = door ? sizeOptions(door) : [];
      this.sizes = sizes.map((s) => ({
        ...s,
        id: `db-size-${s.index}`,
        value: String(s.index),
        selected: job.sizeIndex === s.index,
        // Short for the pill; the reason is in the size warnings under the pills.
        text: s.blocked ? `${s.label} – not offered` : s.label,
      }));
      this.sizeWarnings = sizes
        .filter((s) => s.warning)
        .map(
          (s) =>
            `${s.label}${s.blocked ? ' (not offered, suspected data error)' : ''}: ${s.warning}`,
        );
      this.hasSizeWarnings = this.sizeWarnings.length > 0;
    },

    renderLining() {
      const job = this.job;
      const o = liningOptions(job);
      const view = (list) =>
        list.map((l) =>
          productView(l, job.liningId, {
            detail: [
              l.finishedSizeMm
                ? `Finished ${l.finishedSizeMm}${/\d$/.test(l.finishedSizeMm) ? 'mm' : ''}`
                : '',
              l.suggestedWall ? `Suits: ${l.suggestedWall}` : '',
            ]
              .filter(Boolean)
              .join(' · '),
            hasDetail: !!(l.finishedSizeMm || l.suggestedWall),
          }),
        );
      const wallReady = !o.asksWall || !!job.wall;
      this.lining = {
        asksWall: o.asksWall,
        walls: Object.entries(WALL_LABELS).map(([value, label]) => ({
          value,
          label,
          id: `db-wall-${value}`,
          selected: job.wall === value,
        })),
        showLists: wallReady,
        notes: notesView(o.notes),
        // One list: confirmed first, then those whose size isn't confirmed (tagged on the card).
        choices: [
          ...view(o.confirmed),
          ...view(o.unconfirmed).map((l) => ({ ...l, sizeUnconfirmed: true })),
        ],
        others: view(o.others),
        hasOthers: o.others.length > 0,
        offerNone: wallReady && o.confirmed.length === 0,
        noneSelected: job.liningId === 'none',
        heading: job.doorType === 'external' ? 'Choose a frame' : 'Choose a lining',
      };
    },

    renderFunction() {
      const job = this.job;
      if (!job.doorType) return;
      this.functions = functionOptions(job.doorType).map((f) => ({
        value: f,
        id: `db-fn-${f}`,
        ...FUNCTIONS[f],
        selected: job.doorFunction === f,
      }));
      this.functionNotes = job.doorFunction
        ? notesView(r10Mechanism(job.doorFunction, []).notes)
        : notesView([]);
    },

    renderRoute() {
      const job = this.job;
      const o = packOptions(job);
      this.routes = [
        {
          value: 'pack',
          id: 'db-route-pack',
          label: 'Pack',
          hint: 'Handles with some of the other parts in one box.',
        },
        {
          value: 'parts',
          id: 'db-route-parts',
          label: 'Choose parts separately',
          hint: 'Latch or lock, handles and hinges one by one.',
        },
      ].map((r) => ({ ...r, selected: job.route === r.value }));
      this.showPacks = job.route === 'pack';
      const view = (list) =>
        list.map((p) => {
          const contents = p.contents
            ? Object.entries(p.contents)
                .map(([k, v]) => `${k}: ${v ?? 'not stated'}`)
                .join(' · ')
            : 'Contents not listed';
          return productView(p, job.packId, { detail: contents, hasDetail: true });
        });
      const pack = findPack(job.packId);
      const effect = r13PackEffect(pack, job.hingesPerDoor);
      const kit = r19FireKit(pack);
      const turn = pack ? r15JigtechTurnSet(pack) : { notes: [] };
      this.packs = {
        notes: notesView(o.notes),
        confirmed: view(o.confirmed),
        hasConfirmed: o.confirmed.length > 0,
        unconfirmed: view(o.unconfirmed),
        hasUnconfirmed: o.unconfirmed.length > 0,
        effectNotes: notesView([...effect.notes, ...kit.notes, ...turn.notes]),
      };
    },

    renderLatch() {
      const job = this.job;
      const o = latchOptions(job);
      this.latch = {
        // R10 is already shown under the function choice on the same screen.
        notes: notesView(o.notes.filter((n) => n.ruleId !== 'R10')),
        items: o.items.map((l) =>
          productView(l, job.latchId, {
            detail: [
              `${l.sizeMm}mm`,
              l.finishes.join(', '),
              l.backsetMm === null ? 'Backset not published' : `Backset ${l.backsetMm}mm`,
            ].join(' · '),
            hasDetail: true,
          }),
        ),
        offerNone: o.items.length === 0,
        noneSelected: job.latchId === 'none',
      };
    },

    renderHandle() {
      const job = this.job;
      const o = handleOptions(job);
      this.handle = {
        notes: notesView(o.notes),
        families: o.families.map((f) => ({
          family: f.family,
          id: `db-family-${f.family.replace(/\W+/g, '-').toLowerCase()}`,
          variants: f.variants.map((h) =>
            productView(h, job.handleId, {
              detail: [h.style ?? 'Style not stated', h.finish].join(' · '),
              hasDetail: true,
            }),
          ),
        })),
      };
    },

    renderHinges() {
      const job = this.job;
      const o = hingeOptions(job);
      const hinge = DATA.hinges.find((h) => h.id === job.hingeId) ?? null;
      const maths =
        hinge && o.unitsPerDoor > 0
          ? r21PackMaths(job.doorCount, o.unitsPerDoor, hinge.packQty)
          : null;
      this.hinges = {
        notes: notesView(o.notes),
        perDoorOptions: o.perDoorOptions.map((n) => ({
          value: String(n),
          id: `db-hpd-${n}`,
          label: `${n} per door`,
          selected: o.perDoor === n,
        })),
        canChangePerDoor: o.perDoorOptions.length > 1,
        // Said once: the per-door choice above already shows the number.
        hingeText: hingeText(o),
        hasHingeText: !!hingeText(o),
        needed: o.unitsPerDoor > 0,
        items: o.items.map((h) =>
          productView(h, job.hingeId, {
            detail: [
              `${h.sizeMm}mm`,
              `pack of ${h.packQty}`,
              h.grade ?? '',
              h.maxDoorKg === null ? 'max door weight not stated' : `doors up to ${h.maxDoorKg}kg`,
            ]
              .filter(Boolean)
              .join(' · '),
            hasDetail: true,
          }),
        ),
        padNotes: notesView(hinge ? r9HingePads(hinge).notes : []),
        mathsText: maths
          ? `${job.doorCount} × ${o.unitsPerDoor} = ${maths.needed} hinges: ${maths.packs} pack${maths.packs === 1 ? '' : 's'} of ${hinge.packQty} = ${maths.units} hinges, ${maths.spare} spare.`
          : '',
        hasMaths: !!maths,
      };
    },

    renderFire() {
      const job = this.job;
      const o = fireOptions(job);
      const strips = r21PackMaths(job.doorCount, o.perDoor, 1);
      this.fire = {
        sealNotes: notesView(o.sealNotes),
        closerNotes: notesView(o.closerNotes),
        seals: o.seals.map((s) =>
          productView(s, job.sealId, {
            detail: `${s.widthMm} x ${s.thicknessMm} x ${s.lengthMm}mm`,
            hasDetail: true,
          }),
        ),
        stripsText: `${job.doorCount} door${job.doorCount === 1 ? '' : 's'} × ${o.perDoor} = ${strips.needed} strips.`,
        closerStep: o.closerStep,
        closers: o.closers.map((c) =>
          productView(c, job.closerId, {
            detail: [`Size ${c.powerSize}`, c.certification].join(' · '),
            hasDetail: true,
          }),
        ),
        noCloser: job.closerId === 'none',
      };
    },

    renderSummary() {
      const s = summarise(this.job);
      const size = chosenSize(this.job);
      this.summary = {
        lines: s.lines.map((l, i) => ({
          ...l,
          key: `${l.id}-${i}`,
          img: photo(l.id),
          // Parts list: what it is and its code, above the name.
          metaText: [l.part, l.code ? `Code ${l.code}` : 'Code not stated'].join(' · '),
          // Short form for the running summary: "4 × name", the door's size under it.
          itemText: `${l.qty} × ${l.name}`,
          sub: l.part === 'Door' && size ? `${size.h} x ${size.w} x ${size.t}mm` : '',
          code: l.code ?? 'Not stated',
          unit: money(l.unitExVat),
          unitFrom: l.priceIsFrom,
          line: money(l.lineExVat),
          qtyText: l.qtyDetail,
        })),
        hasLines: s.lines.length > 0,
        noLines: s.lines.length === 0,
        // Phones: the bar's count shows until the parts list, which has its own.
        showBarCount: s.lines.length > 0 && !this.isSummary,
        notConfirmedTitle: `Not confirmed for this build (${s.notConfirmed.length})`,
        total: { exText: formatPrice(s.totalExVat), incText: formatPrice(s.totalIncVat) },
        anyFrom: s.lines.some((l) => l.priceIsFrom),
        basket: s.outcome.outcome === 'basket',
        branch: s.outcome.outcome === 'branch',
        reasons: s.outcome.reasons,
        notConfirmed: s.notConfirmed,
        hasNotConfirmed: s.notConfirmed.length > 0,
        fireStatement: s.fireStatement ?? '',
        isFire: s.fireStatement !== null,
        items: s.lines.reduce((n, l) => n + l.qty, 0),
        vatText: formatPrice(s.totalIncVat - s.totalExVat),
        multiDoor: this.job.doorCount > 1,
        perDoor: money(s.totalExVat / this.job.doorCount),
      };
      const items = this.summary.items;
      this.summary.partsText = `Parts (${items} item${items === 1 ? '' : 's'})`;
      this.renderFulfil();
    },

    renderFulfil() {
      const n = this.summary.items ?? 0;
      const doors = this.job.doorCount;
      const f = this.fulfil;
      f.itemsText = `${n} items for ${doors} door${doors === 1 ? '' : 's'}`;
      f.cLabel = f.cBusy ? 'Adding…' : `Collect all ${n} items`;
      f.dLabel = f.dBusy ? 'Adding…' : `Deliver all ${n} items`;
    },

    /**
     * Can the customer go on from this screen? this.missing lists each empty
     * choice in page order; err shows a message under those Continue found.
     */
    validate() {
      const job = this.job;
      // Only sections on screen: hardware appears once the function (and route) is chosen.
      const has = (k) => !!this.sec[k];
      const size = this.sizes.find((x) => x.selected);
      const checks = {
        job: [['doorType', !job.doorType && 'Choose a door type.']],
        door: [
          ['door', !job.doorId && 'Choose a door.'],
          [
            'size',
            job.doorId &&
              ((job.sizeIndex === null && 'Choose a size.') ||
                (size?.blocked && 'This size isn’t offered. Choose another.')),
          ],
        ],
        lining: [
          ['wall', this.lining.asksWall && !job.wall && 'Choose the wall type.'],
          [
            'lining',
            this.lining.showLists &&
              !job.liningId &&
              (this.lining.offerNone
                ? 'Choose a lining, or “No lining – ask in branch”.'
                : 'Choose a lining.'),
          ],
          [
            'seal',
            has('strips') && !job.sealId && 'Choose an intumescent strip – a fire door needs one.',
          ],
        ],
        function: [
          ['function', !job.doorFunction && 'Choose what the door needs to do.'],
          ['route', has('route') && !job.route && 'Choose a pack or separate parts.'],
          ['pack', job.route === 'pack' && !job.packId && 'Choose a pack.'],
          [
            'latch',
            has('latch') &&
              !job.latchId &&
              (this.latch.offerNone
                ? 'Choose a latch or lock, or “No latch or lock – ask in branch”.'
                : 'Choose a latch or lock.'),
          ],
          ['handle', has('handle') && !job.handleId && 'Choose handles.'],
          ['hinges', has('hinges') && this.hinges.needed && !job.hingeId && 'Choose hinges.'],
        ],
        summary: [],
      };
      this.missing = checks[this.stepId].filter(([, message]) => message);
      this.canContinue = this.missing.length === 0;
      const err = noErrors();
      for (const [key, message] of this.missing) if (this.flagged.includes(key)) err[key] = message;
      this.err = err;
    },
  }));
});
