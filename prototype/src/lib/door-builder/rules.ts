// Door builder rules (docs/door-builder/door-builder-brief.md). One exported
// function per rule in the data file's `rules` array, named by rule id, with
// no UI code. Each returns the items left plus the notes to show, so the page
// shows the basis without logic of its own. Composition helpers at the end
// (options per step, steps, summary) only call these functions.
//
// Data: fixtures/door-builder-data.json, captured 16/12/2026, never edited.
// null = not stated: a product with a null in the attribute a rule needs is
// not a confirmed match.
import raw from '../../fixtures/door-builder-data.json';
import { addVat } from '../vat';
import type {
  Basis,
  Closer,
  Door,
  DoorBuilderData,
  DoorFunction,
  DoorSize,
  DoorType,
  Handle,
  Hinge,
  JigtechAccessory,
  Job,
  LatchLock,
  Lining,
  Mechanism,
  Note,
  Pack,
  RuleResult,
  Seal,
  Wall,
} from './types';

export const DATA = raw as unknown as DoorBuilderData;

/** The three honesty labels, plus the data-gap message. */
export const LABELS: Record<Basis, string> = {
  'product-page': 'Stated by supplier',
  'industry-guidance': 'Industry guidance',
  derived: 'Worked out from product data',
  'data-gap': 'We could not confirm this',
};

const ruleBasis = (id: string): Basis => {
  const rule = DATA.rules.find((r) => r.id === id);
  if (!rule) throw new Error(`Unknown rule ${id}`);
  return rule.basis;
};

/** A note on the rule's own basis, or on 'data-gap' when nothing is confirmed. */
export function note(ruleId: string, message: string, basis: Basis = ruleBasis(ruleId)): Note {
  return { ruleId, basis, label: LABELS[basis], message };
}

const FIRE_HINGES_PER_DOOR = 3;
const STRIPS_PER_DOOR = 3;
const WALL_WIDTHS: Record<Wall, number[]> = { 'block-100': [132], 'stud-75': [108, 106] };
export const WALL_LABELS: Record<Wall, string> = {
  'block-100': '100mm block or timber stud wall',
  'stud-75': '75mm stud wall',
};
const DOOR_TYPE_LABELS: Record<DoorType, string> = {
  internal: 'internal',
  fire: 'fire (FD30)',
  external: 'external',
};

/** Lining width across the wall, from "27 x 132" or "108 x 25, 2100 long". */
export function finishedWidthMm(lining: Lining): number | null {
  const nums = (lining.finishedSizeMm ?? '')
    .match(/\d+(\.\d+)?/g)
    ?.slice(0, 2)
    .map(Number);
  return nums && nums.length === 2 ? Math.max(nums[0], nums[1]) : null;
}

// ─── Rules ──────────────────────────────────────────────────────────────────

/** R1: door type decides the flow. */
export function r1DoorType(type: DoorType, doors: Door[] = DATA.doors): RuleResult<Door> {
  return {
    items: doors.filter((d) => d.type === type),
    notes: [note('R1', `Showing ${DOOR_TYPE_LABELS[type]} doors.`)],
  };
}

/**
 * R2: the lining lists the door width (and height where stated). Linings with
 * suitsDoorWidths null go in `unconfirmed` with a 'check size' note.
 */
export function r2LiningWidth(
  size: DoorSize,
  linings: Lining[] = DATA.linings,
): RuleResult<Lining> & { unconfirmed: Lining[] } {
  const internal = linings.filter((l) => l.use === 'internal');
  const items = internal.filter(
    (l) =>
      l.suitsDoorWidths?.includes(size.w) &&
      (l.suitsDoorHeight == null || l.suitsDoorHeight === size.h),
  );
  const unconfirmed = internal.filter((l) => l.suitsDoorWidths === null);
  const notes = [note('R2', `Linings whose product page lists a ${size.w}mm wide door.`)];
  if (unconfirmed.length)
    notes.push(
      note(
        'R2',
        'Size not confirmed: these pages don’t say which door widths they suit. Check the size before you buy.',
        'data-gap',
      ),
    );
  return { items, unconfirmed, notes };
}

/** R3: fire doors only get fire-rated linings. */
export function r3FireLining(type: DoorType, linings: Lining[]): RuleResult<Lining> {
  if (type !== 'fire') return { items: linings, notes: [] };
  return {
    items: linings.filter((l) => l.fireRated === true),
    notes: [
      note(
        'R3',
        'Fire doors: only fire-rated linings. The lining is part of the fire door assembly.',
      ),
    ],
  };
}

/** R4: no confirmed lining – say so instead of guessing. */
export function r4NoLining(
  type: DoorType,
  size: DoorSize,
  confirmed: Lining[],
): RuleResult<Lining> {
  if (confirmed.length) return { items: confirmed, notes: [] };
  return {
    items: [],
    notes: [
      note(
        'R4',
        `No confirmed lining found online for a ${size.h} x ${size.w}mm ${DOOR_TYPE_LABELS[type]} door; ask in branch.`,
      ),
    ],
  };
}

/**
 * R4b: the wall build-up decides between linings that fit. Returns the
 * linings for this wall (`items`), the rest (`others`, so the customer can
 * override) and the one to pre-select.
 */
export function r4bWallLining(
  wall: Wall,
  linings: Lining[],
): RuleResult<Lining> & { others: Lining[]; preselectedId: string | null } {
  const widths = WALL_WIDTHS[wall];
  const fits = (l: Lining) => {
    const w = finishedWidthMm(l);
    return w !== null && widths.includes(w);
  };
  const items = linings.filter(fits);
  return {
    items,
    others: linings.filter((l) => !fits(l)),
    preselectedId: items[0]?.id ?? null,
    notes: items.length
      ? [
          note(
            'R4b',
            `For a ${WALL_LABELS[wall]}: linings about ${widths.join(' or ')}mm wide when finished.`,
          ),
        ]
      : [],
  };
}

/** R5: external doors get external frames matching width and height. */
export function r5ExternalFrame(
  size: DoorSize,
  linings: Lining[] = DATA.linings,
): RuleResult<Lining> {
  return {
    items: linings.filter(
      (l) =>
        l.use === 'external' && l.suitsDoorWidths?.includes(size.w) && l.suitsDoorHeight === size.h,
    ),
    notes: [note('R5', `External frames for a ${size.h} x ${size.w}mm door.`)],
  };
}

/** R6: fire doors – fire-rated hinges only, 3 per door minimum. */
export function r6FireHinges(
  hinges: Hinge[] = DATA.hinges,
): RuleResult<Hinge> & { perDoor: number } {
  return {
    items: hinges.filter((h) => h.fireRated === true),
    perDoor: FIRE_HINGES_PER_DOOR,
    notes: [note('R6', 'Fire doors need at least 3 fire-rated hinges per door.')],
  };
}

/**
 * R7: hide hinges rated below the door's weight. Weight unknown on a fire
 * door: only hinges rated to 120kg. A null rating is not a confirmed match.
 */
export function r7HingeWeight(door: Door, hinges: Hinge[]): RuleResult<Hinge> {
  if (door.weightKg !== null) {
    const kg = door.weightKg;
    return {
      items: hinges.filter((h) => h.maxDoorKg !== null && h.maxDoorKg >= kg),
      notes: [note('R7', `Hinges rated for at least ${kg}kg, the door’s stated weight.`)],
    };
  }
  if (door.type !== 'fire') return { items: hinges, notes: [] };
  return {
    items: hinges.filter((h) => h.maxDoorKg === 120),
    notes: [
      note('R7', 'The door’s weight isn’t published, so only hinges rated to 120kg are offered.'),
    ],
  };
}

/**
 * R8: non-fire doors – non-fire hinges, 3 per door by default, 2 allowed on
 * internal doors. External doors: the data confirms no hinge for external
 * use, so 100mm hinges are offered with that gap shown.
 */
export function r8InternalHinges(
  type: DoorType,
  hinges: Hinge[] = DATA.hinges,
): RuleResult<Hinge> & { perDoor: number; perDoorOptions: number[] } {
  const nonFire = hinges.filter((h) => h.fireRated === false);
  if (type === 'external')
    return {
      items: nonFire.filter((h) => h.sizeMm === 100),
      perDoor: 3,
      perDoorOptions: [3],
      notes: [
        note(
          'R8',
          'Suitability for external use not confirmed: no hinge in the captured data is stated for external doors.',
          'data-gap',
        ),
      ],
    };
  return {
    items: nonFire,
    perDoor: 3,
    perDoorOptions: [2, 3],
    notes: [note('R8', '3 hinges per door recommended; you can choose 2.')],
  };
}

/** R9: fire hinge without stated intumescent pads – pads may be needed. */
export function r9HingePads(hinge: Hinge): RuleResult<Hinge> {
  if (!hinge.fireRated || hinge.intumescentPadsIncluded === true)
    return { items: [hinge], notes: [] };
  const why = hinge.intumescentPadsIncluded === null ? 'doesn’t say whether' : 'says no';
  return {
    items: [hinge],
    notes: [
      note('R9', `The page ${why} intumescent hinge pads are included. You may need hinge pads.`),
    ],
  };
}

const MECHANISM: Record<DoorFunction, Mechanism> = {
  passage: 'latch',
  bathroom: 'bathroom',
  lockable: 'lock',
};
const MECHANISM_LABELS: Record<Mechanism, string> = {
  latch: 'mortice latch',
  bathroom: 'bathroom lock',
  lock: 'mortice lock',
};

/** Functions the door can have: external doors are lockable only (brief, step 3). */
export function functionOptions(type: DoorType): DoorFunction[] {
  return type === 'external' ? ['lockable'] : ['passage', 'bathroom', 'lockable'];
}

/** R10: the function decides the mechanism – latch, bathroom lock or mortice lock. */
export function r10Mechanism<T extends { function: Mechanism }>(
  fn: DoorFunction,
  items: T[],
): RuleResult<T> & { mechanism: Mechanism } {
  const mechanism = MECHANISM[fn];
  return {
    mechanism,
    items: items.filter((i) => i.function === mechanism),
    notes: [note('R10', `A ${fn} door needs a ${MECHANISM_LABELS[mechanism]}.`)],
  };
}

export interface HandleFamily {
  family: string;
  variants: Handle[];
}

/**
 * R11: handle function equals the mechanism. Grouped by family, then
 * finish; a family with no variant for this function is hidden.
 */
export function r11Handles(
  mechanism: Mechanism,
  handles: Handle[] = DATA.handles,
): RuleResult<Handle> & { families: HandleFamily[] } {
  const items = handles.filter((h) => h.function === mechanism);
  const families: HandleFamily[] = [];
  for (const h of items) {
    const group = families.find((f) => f.family === h.family);
    if (group) group.variants.push(h);
    else families.push({ family: h.family, variants: [h] });
  }
  for (const f of families) f.variants.sort((a, b) => a.finish.localeCompare(b.finish));
  return {
    items,
    families,
    notes: [note('R11', `Handles made for a ${MECHANISM_LABELS[mechanism]}.`)],
  };
}

/** R12: fire doors – only latches and locks stated as fire door suitable. */
export function r12FireLatches(type: DoorType, items: LatchLock[]): RuleResult<LatchLock> {
  if (type !== 'fire') return { items, notes: [] };
  const left = items.filter((i) => i.fireDoorSuitable === true);
  const notes = [
    note('R12', 'Fire doors: only latches and locks the page states are fire door suitable.'),
  ];
  if (!left.length)
    notes.push(
      note(
        'R12',
        'None of the captured products of this kind is stated as suitable for fire doors; ask in branch.',
        'data-gap',
      ),
    );
  return { items: left, notes };
}

export interface PackEffect {
  skipHandle: boolean;
  skipLatch: boolean;
  hingesFromPack: number;
  extraHingesPerDoor: number;
}

/**
 * R13: a pack removes the handle step, the latch step if it includes a latch,
 * and the hinges it includes from the hinges needed.
 */
export function r13PackEffect(
  pack: Pack | null,
  hingesPerDoor: number,
): RuleResult<Pack> & PackEffect {
  if (!pack)
    return {
      items: [],
      notes: [],
      skipHandle: false,
      skipLatch: false,
      hingesFromPack: 0,
      extraHingesPerDoor: hingesPerDoor,
    };
  const hingesFromPack = pack.includesHinges ?? 0;
  const extra = Math.max(0, hingesPerDoor - hingesFromPack);
  const notes: Note[] = [];
  if (pack.includesLatch === true)
    notes.push(note('R13', 'The pack includes a latch, so there’s no separate latch step.'));
  else if (pack.includesLatch == null)
    notes.push(
      note(
        'R13',
        'The page doesn’t say whether the pack includes a latch, so choose one.',
        'data-gap',
      ),
    );
  if (hingesFromPack > 0)
    notes.push(
      note(
        'R13',
        `The pack includes ${hingesFromPack} hinges per door, so ${extra} more ${extra === 1 ? 'is' : 'are'} needed per door.`,
      ),
    );
  return {
    items: [pack],
    notes,
    skipHandle: true,
    skipLatch: pack.includesLatch === true,
    hingesFromPack,
    extraHingesPerDoor: extra,
  };
}

/** R14: standard and Jigtech packs aren't offered for fire doors; the fire kit only for fire doors. */
export function r14FirePacks(type: DoorType, packs: Pack[]): RuleResult<Pack> {
  if (type === 'fire')
    return {
      items: packs.filter((p) => p.system === 'fire-kit'),
      notes: [
        note(
          'R14',
          'Standard packs (non-fire hinges, latch not marked fire suitable) aren’t offered for fire doors.',
        ),
      ],
    };
  return { items: packs.filter((p) => p.system !== 'fire-kit'), notes: [] };
}

/**
 * R15: Jigtech packs only where the door thickness is within the stated
 * range. Thickness not stated: `unconfirmed`. Always: needs the Jigtech Pro Kit.
 */
export function r15Jigtech(
  thicknessMm: number,
  packs: Pack[],
): RuleResult<Pack> & { unconfirmed: Pack[] } {
  const isJig = (p: Pack) => p.system === 'jigtech';
  const fits = (p: Pack) =>
    !isJig(p) ||
    (p.doorThicknessMm !== null &&
      thicknessMm >= Math.min(...p.doorThicknessMm) &&
      thicknessMm <= Math.max(...p.doorThicknessMm));
  const items = packs.filter(fits);
  const unconfirmed = packs.filter((p) => isJig(p) && p.doorThicknessMm === null);
  const notes: Note[] = [];
  if (packs.some(isJig)) notes.push(note('R15', 'Jigtech packs require the Jigtech Pro Kit jig.'));
  if (unconfirmed.length)
    notes.push(
      note(
        'R15',
        'Door thickness not stated on these Jigtech pages, so they’re not a confirmed match.',
        'data-gap',
      ),
    );
  return { items, unconfirmed, notes };
}

/** R15: a Jigtech bathroom pack needs the turn and release set in the same finish. */
export function r15JigtechTurnSet(
  pack: Pack,
  accessories: JigtechAccessory[] = DATA.jigtechAccessories,
): RuleResult<JigtechAccessory> {
  if (pack.system !== 'jigtech' || pack.function !== 'bathroom') return { items: [], notes: [] };
  const set = accessories.find(
    (a) => a.name.includes('Turn & Release') && a.finish === pack.finish,
  );
  if (!set)
    return {
      items: [],
      notes: [note('R15', `No turn and release set in ${pack.finish} was captured.`, 'data-gap')],
    };
  return {
    items: [set],
    notes: [
      note('R15', `Bathroom use needs a turn and release set in the same finish (${set.finish}).`),
    ],
  };
}

/** R16: fire doors – intumescent strips for the door's rating, 3 per door. */
export function r16IntumescentStrips(
  door: Door,
  seals: Seal[] = DATA.seals,
): RuleResult<Seal> & { perDoor: number } {
  return {
    items: seals.filter((s) => door.fireRating !== null && s.fireDoorUse.includes(door.fireRating)),
    perDoor: STRIPS_PER_DOOR,
    notes: [
      note(
        'R16',
        'Required: 3 strips per door (two jambs and the head). Each side is shorter than one 2100mm strip.',
      ),
    ],
  };
}

/** R17: groove width isn't published – both strip widths stay, with a check. */
export function r17GrooveWidth(seals: Seal[]): RuleResult<Seal> {
  return {
    items: seals,
    notes: [
      note(
        'R17',
        'The lining’s groove width isn’t published, so we can’t say whether the 10mm or 15mm strip fits. Check the door’s fitting instructions.',
      ),
    ],
  };
}

const parseMm = (value: string) => value.match(/\d+/g)?.map(Number) ?? [];

/** R18: optional closer, 'where required'; hide closers rated below the door. */
export function r18Closers(
  door: Door,
  size: DoorSize,
  closers: Closer[] = DATA.closers,
): RuleResult<Closer> {
  const items = closers.filter((c) => {
    if (!c.fireDoorSuitable) return false;
    if (c.maxDoorKg !== null && door.weightKg !== null && c.maxDoorKg < door.weightKg) return false;
    if (c.maxDoorMm !== null) {
      const [h, w] = parseMm(c.maxDoorMm);
      if (size.h > h || size.w > w) return false;
    }
    return true;
  });
  const notes = [note('R18', 'Optional: a door closer is needed where required for the location.')];
  if (items.some((c) => c.maxDoorKg === null || c.maxDoorMm === null))
    notes.push(note('R18', 'Some closers don’t state a maximum door weight or size.', 'data-gap'));
  return { items, notes };
}

export interface KitEffect {
  replaces: ('hinges' | 'latch' | 'handle' | 'closer')[];
}

/**
 * R19: the Union fire door kit replaces the hinge, lock, handle, closer and
 * hinge-pad steps on a lockable fire door. Strips and lining still needed.
 */
export function r19FireKit(pack: Pack | null): RuleResult<Pack> & KitEffect {
  if (pack?.system !== 'fire-kit') return { items: [], notes: [], replaces: [] };
  return {
    items: [pack],
    replaces: ['hinges', 'latch', 'handle', 'closer'],
    notes: [
      note(
        'R19',
        'The kit replaces the hinges, lock, handles, closer and hinge pads. You still need the lining and intumescent strips.',
      ),
    ],
  };
}

export interface Outcome {
  outcome: 'basket' | 'branch';
  reasons: string[];
}

/** R20: anything not sold online → send the list to branch for a quote. */
export function r20Outcome(
  products: { name: string; buyOnline?: boolean }[],
): RuleResult<{ name: string }> & Outcome {
  const branchOnly = products.filter((p) => p.buyOnline === false);
  if (!branchOnly.length) return { items: [], notes: [], outcome: 'basket', reasons: [] };
  const reasons = branchOnly.map(
    (p) => `${p.name} isn’t available to buy online; order it in branch.`,
  );
  return {
    items: branchOnly,
    outcome: 'branch',
    reasons,
    notes: reasons.map((r) => note('R20', r)),
  };
}

export interface PackMaths {
  needed: number;
  packs: number;
  units: number;
  spare: number;
}

/** R21: packs = ceil(doors × units per door / pack size), with the spare. */
export function r21PackMaths(doors: number, perDoor: number, packQty: number): PackMaths {
  const needed = doors * perDoor;
  const packs = Math.ceil(needed / packQty);
  const units = packs * packQty;
  return { needed, packs, units, spare: units - needed };
}

export const R22_SENTENCE =
  'Check every component against the door manufacturer’s fitting instructions and fire certificate.';

/** R22: never call a fire door set compliant – say this instead. */
export function r22FireStatement(type: DoorType): RuleResult<string> {
  return type === 'fire'
    ? { items: [R22_SENTENCE], notes: [note('R22', R22_SENTENCE)] }
    : { items: [], notes: [] };
}

// ─── Composition (calls the rules; adds no rules of its own) ─────────────────

const byId = <T extends { id: string }>(list: T[], id: string | null) =>
  id ? (list.find((i) => i.id === id) ?? null) : null;

export const findDoor = (id: string | null) => byId(DATA.doors, id);
export const findPack = (id: string | null) => byId(DATA.packs, id);

export function emptyJob(): Job {
  return {
    doorType: null,
    doorCount: 1,
    doorId: null,
    sizeIndex: null,
    wall: null,
    liningId: null,
    doorFunction: null,
    route: null,
    packId: null,
    latchId: null,
    handleId: null,
    hingeId: null,
    hingesPerDoor: 3,
    sealId: null,
    closerId: null,
  };
}

export function chosenSize(job: Job): DoorSize | null {
  const door = findDoor(job.doorId);
  return door && job.sizeIndex !== null ? (door.sizes[job.sizeIndex] ?? null) : null;
}

export interface SizeOption {
  index: number;
  size: DoorSize;
  label: string;
  blocked: boolean;
  warning: string | null;
}

/**
 * A door's sizes. A size its own flag calls a suspected data error is
 * blocked on a fire door (FD30 not 44mm thick, as the Mexicano flag asks)
 * and warned about otherwise (the Colonial 54mm flag).
 */
export function sizeOptions(door: Door): SizeOption[] {
  return door.sizes.map((size, index) => {
    const flag =
      door.flags.find(
        (f) => f.includes(`${size.w}mm size`) || f.includes(`${size.h} x ${size.w} size`),
      ) ?? null;
    const blocked = door.type === 'fire' && size.t !== 44 && flag !== null;
    return {
      index,
      size,
      label: `${size.h} x ${size.w} x ${size.t}mm`,
      blocked,
      warning: flag,
    };
  });
}

export interface LiningOptions {
  confirmed: Lining[];
  others: Lining[];
  unconfirmed: Lining[];
  preselectedId: string | null;
  notes: Note[];
  /** Internal and fire doors ask the wall type (R4b). */
  asksWall: boolean;
}

/** Step 2: R2 → R3 → R4 → R4b, or R5 for external doors. */
export function liningOptions(job: Job): LiningOptions {
  const door = findDoor(job.doorId);
  const size = chosenSize(job);
  const none: LiningOptions = {
    confirmed: [],
    others: [],
    unconfirmed: [],
    preselectedId: null,
    notes: [],
    asksWall: false,
  };
  if (!door || !size) return none;
  if (door.type === 'external') {
    const r5 = r5ExternalFrame(size);
    const r4 = r4NoLining(door.type, size, r5.items);
    return {
      ...none,
      confirmed: r5.items,
      preselectedId: r5.items[0]?.id ?? null,
      notes: [...r5.notes, ...r4.notes],
    };
  }
  const r2 = r2LiningWidth(size);
  const r3 = r3FireLining(door.type, r2.items);
  const r3Unconfirmed = r3FireLining(door.type, r2.unconfirmed);
  const r4 = r4NoLining(door.type, size, r3.items);
  const notes = [...r2.notes.slice(0, 1), ...r3.notes, ...r4.notes];
  if (r3Unconfirmed.items.length) notes.push(...r2.notes.slice(1));
  if (!job.wall || !r3.items.length)
    return {
      ...none,
      confirmed: r3.items,
      unconfirmed: r3Unconfirmed.items,
      notes,
      asksWall: true,
    };
  const r4b = r4bWallLining(job.wall, r3.items);
  return {
    confirmed: r4b.items,
    others: r4b.others,
    unconfirmed: r3Unconfirmed.items,
    preselectedId: r4b.preselectedId,
    notes: [...notes, ...r4b.notes],
    asksWall: true,
  };
}

export interface PackOptions {
  confirmed: Pack[];
  unconfirmed: Pack[];
  notes: Note[];
}

/** Step 4 packs: R10 (function) → R14 (fire) → R15 (Jigtech thickness). R19 via the lockable filter. */
export function packOptions(job: Job): PackOptions {
  const door = findDoor(job.doorId);
  const size = chosenSize(job);
  if (!door || !size || !job.doorFunction) return { confirmed: [], unconfirmed: [], notes: [] };
  const r10 = r10Mechanism(job.doorFunction, DATA.packs);
  const r14 = r14FirePacks(door.type, r10.items);
  const r15 = r15Jigtech(size.t, r14.items);
  const confirmed = r15.items.filter((p) => !r15.unconfirmed.includes(p));
  return { confirmed, unconfirmed: r15.unconfirmed, notes: [...r14.notes, ...r15.notes] };
}

/** Step 5: R10 → R12. */
export function latchOptions(job: Job): RuleResult<LatchLock> {
  const door = findDoor(job.doorId);
  if (!door || !job.doorFunction) return { items: [], notes: [] };
  const r10 = r10Mechanism(job.doorFunction, DATA.latchesAndLocks);
  const pack = job.route === 'pack' ? findPack(job.packId) : null;
  // Compatibility (audit 18/12/2026): Jigtech furniture fits its own jig-cut
  // latch. None was captured, and a standard mortice latch isn't confirmed to
  // fit, so the latch is left to the branch.
  if (pack?.system === 'jigtech')
    return {
      items: [],
      notes: [
        ...r10.notes,
        note(
          'R15',
          'No Jigtech latch was captured, and a standard mortice latch isn’t confirmed to fit the Jigtech system. Ask in branch for the matching latch.',
          'data-gap',
        ),
      ],
    };
  const r12 = r12FireLatches(door.type, r10.items);
  const lockToBranch = door.type === 'fire' && !r12.items.length && r10.mechanism === 'lock';
  // A lockable fire door says once what to do instead of the general R12 gap.
  const notes = [
    ...r10.notes,
    ...(lockToBranch ? r12.notes.filter((n) => n.basis !== 'data-gap') : r12.notes),
  ];
  if (lockToBranch)
    notes.push(
      note(
        'R12',
        'No fire-suitable mortice lock was captured. Choose the fire door kit as a pack instead, or ask in branch for the lock and its handles.',
        'data-gap',
      ),
    );
  if (door.type === 'external')
    notes.push(
      note(
        'R10',
        'External door locks to BS 3621 weren’t captured. Check any lock suits an external door.',
        'data-gap',
      ),
    );
  return { items: r12.items, notes };
}

/** Step 6: R11. */
export function handleOptions(job: Job): RuleResult<Handle> & { families: HandleFamily[] } {
  if (!job.doorFunction) return { items: [], notes: [], families: [] };
  const { mechanism } = r10Mechanism(job.doorFunction, []);
  const r11 = r11Handles(mechanism);
  const door = findDoor(job.doorId);
  const gap = (text: string) => note('R11', text, 'data-gap');
  if (door?.type === 'fire')
    r11.notes.push(
      gap(
        'No handle page says it’s suitable for fire doors. Check against the door’s fire certificate.',
      ),
    );
  if (door?.type === 'external') {
    const unconfirmed = r11.items.filter((h) => !externalConfirmed(h)).map((h) => h.name);
    if (unconfirmed.length)
      r11.notes.push(gap(`External use not confirmed for ${unconfirmed.join(' and ')}.`));
  }
  return r11;
}

/** A handle's own page says it suits external doors (and doesn't say internal only). */
export const externalConfirmed = (h: Handle) =>
  /external doors/i.test(h.notes ?? '') && !/internal doors only/i.test(h.notes ?? '');

/**
 * A lockable fire door bought as separate parts with no fire-suitable lock
 * captured: the lock goes to the branch, so its handles do too.
 */
export function handlesWithBranchLock(job: Job): boolean {
  const door = findDoor(job.doorId);
  return (
    door?.type === 'fire' &&
    job.doorFunction === 'lockable' &&
    job.route !== 'pack' &&
    latchOptions(job).items.length === 0
  );
}

const FINISHES = [
  'chrome plated',
  'satin chrome',
  'satin nickel',
  'brass plated',
  'polished chrome',
  'satin stainless steel',
];

/**
 * Compatibility (audit 18/12/2026): a pack's own hinges set the size, type
 * and finish of the extra hinges, so one door doesn't mix hinges. From the
 * pack's contents (size, ball bearing), finish from the contents or the pack.
 */
export function packHinges(pack: Pack, hinges: Hinge[]): RuleResult<Hinge> {
  const text = (pack.contents?.hinges ?? '').toLowerCase();
  const size = Number(/(\d+)\s*mm/.exec(text)?.[1] ?? NaN);
  const ball = text.includes('ball bearing');
  const finish = FINISHES.find((f) => text.includes(f)) ?? pack.finish?.toLowerCase() ?? '';
  const items = hinges.filter(
    (h) =>
      h.sizeMm === size &&
      h.name.toLowerCase().includes('ball bearing') === ball &&
      finish !== '' &&
      h.name.toLowerCase().includes(finish),
  );
  const described = `${size}mm${ball ? ' ball bearing' : ''}, ${finish || 'finish not stated'}`;
  return {
    items,
    notes: items.length
      ? [note('R13', `Matches the pack’s own hinges (${described}).`)]
      : [
          note(
            'R13',
            `No hinge matching the pack’s own (${described}) was captured. Choose 2 per door, or ask in branch for a matching one.`,
            'data-gap',
          ),
        ],
  };
}

export interface HingeOptions {
  items: Hinge[];
  notes: Note[];
  perDoor: number;
  perDoorOptions: number[];
  fromPack: number;
  unitsPerDoor: number;
}

/** Step 7: R6 → R7 (fire) or R8 (non-fire), less the pack's hinges (R13). */
export function hingeOptions(job: Job): HingeOptions {
  const door = findDoor(job.doorId);
  const empty = {
    items: [],
    notes: [],
    perDoor: 0,
    perDoorOptions: [],
    fromPack: 0,
    unitsPerDoor: 0,
  };
  if (!door) return empty;
  const pack = job.route === 'pack' ? findPack(job.packId) : null;
  if (door.type === 'fire') {
    const r6 = r6FireHinges();
    const r7 = r7HingeWeight(door, r6.items);
    const r13 = r13PackEffect(pack, r6.perDoor);
    return {
      items: r7.items,
      notes: [...r6.notes, ...r7.notes],
      perDoor: r6.perDoor,
      perDoorOptions: [r6.perDoor],
      fromPack: r13.hingesFromPack,
      unitsPerDoor: r13.extraHingesPerDoor,
    };
  }
  const r8 = r8InternalHinges(door.type);
  const perDoor = r8.perDoorOptions.includes(job.hingesPerDoor) ? job.hingesPerDoor : r8.perDoor;
  const r7 = r7HingeWeight(door, r8.items);
  const r13 = r13PackEffect(pack, perDoor);
  const match = pack && r13.hingesFromPack > 0 ? packHinges(pack, r7.items) : null;
  return {
    items: match ? match.items : r7.items,
    notes: [
      ...r8.notes,
      ...r7.notes,
      ...r13.notes.filter((n) => n.message.includes('hinges')),
      ...(match && r13.extraHingesPerDoor > 0 ? match.notes : []),
    ],
    perDoor,
    perDoorOptions: r8.perDoorOptions,
    fromPack: r13.hingesFromPack,
    unitsPerDoor: r13.extraHingesPerDoor,
  };
}

/** Step 8: R16 + R17 strips, R18 closers (not with the kit, R19). */
export function fireOptions(job: Job): {
  seals: Seal[];
  closers: Closer[];
  sealNotes: Note[];
  closerNotes: Note[];
  perDoor: number;
  closerStep: boolean;
} {
  const door = findDoor(job.doorId);
  const size = chosenSize(job);
  if (!door || !size || door.type !== 'fire')
    return {
      seals: [],
      closers: [],
      sealNotes: [],
      closerNotes: [],
      perDoor: 0,
      closerStep: false,
    };
  const r16 = r16IntumescentStrips(door);
  const r17 = r17GrooveWidth(r16.items);
  const r18 = r18Closers(door, size);
  const kit = r19FireKit(job.route === 'pack' ? findPack(job.packId) : null);
  return {
    seals: r17.items,
    closers: r18.items,
    sealNotes: [...r16.notes, ...r17.notes],
    closerNotes: [...r18.notes, ...kit.notes],
    perDoor: r16.perDoor,
    closerStep: !kit.replaces.includes('closer'),
  };
}

/** The five screens, always in this order (same flow as the chat prototype). */
export type StepId = 'job' | 'door' | 'lining' | 'function' | 'summary';
export const STEPS: readonly StepId[] = ['job', 'door', 'lining', 'function', 'summary'];

/** The screens. Fixed: the parts that vary live in sections (partsFor). */
export function stepsFor(): StepId[] {
  return [...STEPS];
}

/**
 * Parts sections that apply to this job, in order. Hardware sections sit on
 * the Function screen, fire strips on the Lining screen, the closer on the
 * Function screen. Sections that don't apply are left out, never disabled.
 */
export type PartsSection = 'route' | 'latch' | 'handle' | 'hinges' | 'fire';

export function partsFor(job: Job): PartsSection[] {
  const door = findDoor(job.doorId);
  const sections: PartsSection[] = [];
  const packs = packOptions(job);
  const hasPacks = packs.confirmed.length + packs.unconfirmed.length > 0;
  if (!job.doorFunction || hasPacks) sections.push('route');
  const pack = job.route === 'pack' ? findPack(job.packId) : null;
  const effect = r13PackEffect(pack, job.hingesPerDoor);
  const kit = r19FireKit(pack);
  if (!(effect.skipLatch || kit.replaces.includes('latch'))) sections.push('latch');
  if (!(effect.skipHandle || kit.replaces.includes('handle') || handlesWithBranchLock(job)))
    sections.push('handle');
  if (!kit.replaces.includes('hinges')) sections.push('hinges');
  if (door?.type === 'fire') sections.push('fire');
  return sections;
}

export interface SummaryLine {
  part: string;
  id: string;
  name: string;
  code: string | null;
  unitExVat: number;
  priceIsFrom: boolean;
  qty: number;
  /** "2 packs of 3 = 6 hinges, 0 spare" where packs apply. */
  qtyDetail: string;
  lineExVat: number;
  url: string;
  buyOnline: boolean;
}

export interface Summary {
  lines: SummaryLine[];
  totalExVat: number;
  totalIncVat: number;
  outcome: Outcome;
  notConfirmed: string[];
  fireStatement: string | null;
}

const pence = (pounds: number) => Math.round(pounds * 100);

/** The parts list for the job (R20, R21, R22 and every note that applied). */
export function summarise(job: Job): Summary {
  const door = findDoor(job.doorId);
  const size = chosenSize(job);
  const lines: SummaryLine[] = [];
  const gaps: string[] = [];
  if (!door || !size)
    return {
      lines,
      totalExVat: 0,
      totalIncVat: 0,
      outcome: { outcome: 'basket', reasons: [] },
      notConfirmed: gaps,
      fireStatement: null,
    };
  const doors = job.doorCount;
  const steps = partsFor(job);
  const flagsOf = (p: { name: string; flags?: string[] }) =>
    (p.flags ?? []).forEach((f) => gaps.push(`${p.name}: ${f}`));
  const add = (
    part: string,
    p: {
      id: string;
      name: string;
      code?: string | null;
      priceExVat: number;
      priceIsFrom?: boolean;
      url: string;
      buyOnline?: boolean;
      flags?: string[];
    },
    qty: number,
    qtyDetail: string,
    over: { code?: string | null; url?: string } = {},
  ) => {
    lines.push({
      part,
      id: p.id,
      name: p.name,
      code: over.code ?? p.code ?? null,
      unitExVat: p.priceExVat,
      priceIsFrom: p.priceIsFrom === true,
      qty,
      qtyDetail,
      lineExVat: (pence(p.priceExVat) * qty) / 100,
      url: over.url ?? p.url,
      buyOnline: p.buyOnline !== false,
    });
    flagsOf(p);
    if (p.priceIsFrom)
      gaps.push(`${p.name}: “from” price; the price for your choice may be higher.`);
  };
  const each = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;

  // Door
  add('Door', door, doors, each(doors, 'door'), {
    code: size.code ?? door.code ?? null,
    url: size.url ?? door.url,
  });
  if (door.weightKg === null) gaps.push(`${door.name}: weight not published.`);
  if (door.type === 'fire')
    gaps.push(`${door.name}: no fire certificate or permitted-component list was available.`);

  // Lining
  const linings = liningOptions(job);
  // Only the gap about this build's lining (R4), not notes about options not chosen.
  linings.notes.filter((n) => n.ruleId === 'R4').forEach((n) => gaps.push(n.message));
  const lining = byId(DATA.linings, job.liningId);
  if (lining) {
    add(door.type === 'external' ? 'Frame' : 'Lining', lining, doors, each(doors, 'set'));
    if (linings.unconfirmed.some((l) => l.id === lining.id))
      gaps.push(`${lining.name}: door widths not stated; check the size.`);
  } else gaps.push('No lining or frame in this list.');

  // Pack or kit
  const pack = job.route === 'pack' ? findPack(job.packId) : null;
  if (pack) {
    add(
      pack.system === 'fire-kit' ? 'Fire door kit' : 'Handle pack',
      pack,
      doors,
      each(doors, 'pack'),
    );
    const effect = r13PackEffect(pack, job.hingesPerDoor);
    effect.notes.filter((n) => n.basis === 'data-gap').forEach((n) => gaps.push(n.message));
    if (pack.system === 'jigtech') {
      if (pack.doorThicknessMm === null) gaps.push(`${pack.name}: door thickness not stated.`);
      const turn = r15JigtechTurnSet(pack);
      turn.items.forEach((t) => add('Turn and release', t, doors, each(doors, 'set')));
      turn.notes.filter((n) => n.basis === 'data-gap').forEach((n) => gaps.push(n.message));
    }
  }

  // Latch or lock
  if (steps.includes('latch')) {
    const options = latchOptions(job);
    options.notes.filter((n) => n.basis === 'data-gap').forEach((n) => gaps.push(n.message));
    const latch = byId(DATA.latchesAndLocks, job.latchId);
    if (latch) {
      add(latch.function === 'latch' ? 'Latch' : 'Lock', latch, doors, each(doors, 'unit'));
      if (latch.backsetMm === null) gaps.push(`${latch.name}: backset not published.`);
      if (latch.notes?.includes('not read')) gaps.push(`${latch.name}: ${latch.notes}`);
    } else gaps.push('No latch or lock in this list.');
  }

  // Handle
  if (steps.includes('handle')) {
    const handle = byId(DATA.handles, job.handleId);
    if (handle) {
      add('Handles', handle, doors, each(doors, 'pair'));
      if (door.type === 'fire') gaps.push(`${handle.name}: not stated as suitable for fire doors.`);
      if (door.type === 'external' && !externalConfirmed(handle))
        gaps.push(`${handle.name}: external use not confirmed.`);
    }
  } else if (handlesWithBranchLock(job)) {
    gaps.push('Handles: ask in branch with the lock, as no fire-suitable lock was captured.');
  }

  // Hinges (R21)
  if (steps.includes('hinges')) {
    const options = hingeOptions(job);
    options.notes.filter((n) => n.basis === 'data-gap').forEach((n) => gaps.push(n.message));
    const hinge = byId(DATA.hinges, job.hingeId);
    if (hinge && options.unitsPerDoor > 0) {
      const m = r21PackMaths(doors, options.unitsPerDoor, hinge.packQty);
      add(
        'Hinges',
        hinge,
        m.packs,
        `${each(m.packs, 'pack')} of ${hinge.packQty} = ${m.units} hinges, ${m.spare} spare`,
      );
      // R9, unless the hinge's own flag already says it.
      if (!(hinge.flags ?? []).some((f) => f.includes('hinge pads')))
        r9HingePads(hinge).notes.forEach((n) => gaps.push(`${hinge.name}: ${n.message}`));
    }
  }

  // Fire parts
  let fireStatement: string | null = null;
  if (door.type === 'fire') {
    const fire = fireOptions(job);
    const seal = byId(DATA.seals, job.sealId);
    if (seal) {
      const m = r21PackMaths(doors, fire.perDoor, 1);
      add('Intumescent strip', seal, m.packs, `${m.units} strips (${fire.perDoor} per door)`);
    } else gaps.push('No intumescent strip in this list; it’s required.');
    gaps.push(r17GrooveWidth([]).notes[0].message);
    const closer = fire.closerStep ? byId(DATA.closers, job.closerId) : null;
    if (closer) {
      add('Door closer', closer, doors, each(doors, 'closer'));
      if (closer.maxDoorKg === null || closer.maxDoorMm === null)
        gaps.push(`${closer.name}: maximum door weight or size not stated.`);
    }
    fireStatement = r22FireStatement(door.type).items[0] ?? null;
  }

  const totalPence = lines.reduce((sum, l) => sum + pence(l.lineExVat), 0);
  return {
    lines,
    totalExVat: totalPence / 100,
    totalIncVat: addVat(totalPence / 100),
    outcome: r20Outcome(lines.map((l) => ({ name: l.name, buyOnline: l.buyOnline }))),
    notConfirmed: [...new Set(gaps)],
    fireStatement,
  };
}
