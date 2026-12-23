import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DATA,
  LABELS,
  R22_SENTENCE,
  emptyJob,
  fireOptions,
  findDoor,
  findPack,
  functionOptions,
  hingeOptions,
  liningOptions,
  packOptions,
  r10Mechanism,
  r11Handles,
  r12FireLatches,
  r13PackEffect,
  r14FirePacks,
  r15Jigtech,
  r15JigtechTurnSet,
  r16IntumescentStrips,
  r17GrooveWidth,
  r18Closers,
  r19FireKit,
  r1DoorType,
  r20Outcome,
  r21PackMaths,
  r22FireStatement,
  r2LiningWidth,
  r3FireLining,
  r4NoLining,
  r4bWallLining,
  r5ExternalFrame,
  r6FireHinges,
  r7HingeWeight,
  r8InternalHinges,
  r9HingePads,
  sizeOptions,
  handleOptions,
  latchOptions,
  partsFor,
  stepsFor,
  summarise,
} from './rules';
import type { Door, Job } from './types';

const door = (id: string): Door => {
  const d = findDoor(id);
  if (!d) throw new Error(`no door ${id}`);
  return d;
};
const ids = (list: { id: string }[]) => list.map((i) => i.id);
const sizeIndex = (id: string, w: number) => door(id).sizes.findIndex((s) => s.w === w);
const job = (over: Partial<Job>): Job => ({ ...emptyJob(), ...over });
const hinge = (id: string) => DATA.hinges.find((h) => h.id === id)!;

describe('the data file', () => {
  it('has every rule the module implements, and the counts the brief gives', () => {
    expect(DATA.rules.map((r) => r.id)).toEqual([
      'R1',
      'R2',
      'R3',
      'R4',
      'R4b',
      'R5',
      'R6',
      'R7',
      'R8',
      'R9',
      'R10',
      'R11',
      'R12',
      'R13',
      'R14',
      'R15',
      'R16',
      'R17',
      'R18',
      'R19',
      'R20',
      'R21',
      'R22',
    ]);
    expect(DATA.doors).toHaveLength(15);
    expect(DATA.linings).toHaveLength(11);
    expect(DATA.hinges).toHaveLength(9);
    expect(DATA.latchesAndLocks).toHaveLength(10);
    expect(DATA.handles).toHaveLength(5);
    expect(DATA.packs).toHaveLength(13);
  });
});

describe('brief test cases', () => {
  it('762mm FD30 door with a 100mm block wall returns only the Firecheck 38 x 138 lining', () => {
    const o = liningOptions(
      job({ doorType: 'fire', doorId: 'door-primed-fd30', sizeIndex: 0, wall: 'block-100' }),
    );
    expect(ids(o.confirmed)).toEqual(['lining-firecheck-38x138']);
    expect(o.unconfirmed).toEqual([]);
    expect(o.preselectedId).toBe('lining-firecheck-38x138');
  });

  it('686mm fire door returns no lining and the R4 message', () => {
    const o = liningOptions(
      job({
        doorType: 'fire',
        doorId: 'door-belize-oak-fd30',
        sizeIndex: sizeIndex('door-belize-oak-fd30', 686),
        wall: 'block-100',
      }),
    );
    expect(o.confirmed).toEqual([]);
    expect(o.unconfirmed).toEqual([]);
    expect(o.notes.find((n) => n.ruleId === 'R4')?.message).toContain(
      'No confirmed lining found online',
    );
  });

  it('fire door with unknown weight gets only 120kg hinges; the 32.25kg Primed FD30 also allows Class 7', () => {
    const unknown = hingeOptions(
      job({ doorType: 'fire', doorId: 'door-vertical5-fd30', sizeIndex: 0 }),
    );
    expect(unknown.items.every((h) => h.maxDoorKg === 120)).toBe(true);
    expect(ids(unknown.items)).toEqual([
      'hinge-fire-c13-100-sss',
      'hinge-fire-eclipse-g13-102-sss',
    ]);

    const primed = hingeOptions(
      job({ doorType: 'fire', doorId: 'door-primed-fd30', sizeIndex: 0 }),
    );
    expect(ids(primed.items)).toContain('hinge-fire-c7-102-cp');
    expect(primed.items.every((h) => h.fireRated)).toBe(true);
  });

  it('Victorian Scroll pack on an internal door with 3 hinges per door asks for 1 more per door', () => {
    const j = job({
      doorType: 'internal',
      doorId: 'door-hardboard-white',
      sizeIndex: sizeIndex('door-hardboard-white', 762),
      doorFunction: 'passage',
      route: 'pack',
      packId: 'pack-vscroll-latch-pc',
      hingesPerDoor: 3,
    });
    expect(hingeOptions(j).unitsPerDoor).toBe(1);
    expect(partsFor(j)).not.toContain('latch');
  });

  it('pack maths', () => {
    expect(r21PackMaths(8, 3, 3)).toEqual({ needed: 24, packs: 8, units: 24, spare: 0 });
    expect(r21PackMaths(8, 3, 2)).toEqual({ needed: 24, packs: 12, units: 24, spare: 0 });
    expect(r21PackMaths(3, 3, 2)).toEqual({ needed: 9, packs: 5, units: 10, spare: 1 });
  });

  it.each(['door-vancouver-grey', 'door-belize-oak-fd30', 'door-4panel-oak-fd30'])(
    'any build with %s ends in "send to branch"',
    (id) => {
      const d = door(id);
      const s = summarise(job({ doorType: d.type, doorId: id, sizeIndex: d.sizes.length - 1 }));
      expect(s.outcome.outcome).toBe('branch');
      expect(s.outcome.reasons[0]).toContain(d.name);
    },
  );
});

describe('one test per rule', () => {
  it('R1: door type decides which doors show', () => {
    const r = r1DoorType('fire');
    expect(r.items.every((d) => d.type === 'fire')).toBe(true);
    expect(r.items).toHaveLength(7);
    expect(r.notes[0].label).toBe(LABELS.derived);
  });

  it('R2: linings must list the door width; null widths go to "size not confirmed"', () => {
    const r = r2LiningWidth({ h: 1981, w: 838, t: 35 });
    expect(ids(r.items)).toEqual([
      'lining-sawn-32x138',
      'lining-sawn-32x115',
      'lining-firecheck-38x138',
      'lining-firecheck-38x115',
    ]);
    expect(ids(r.unconfirmed)).toEqual(['lining-mdf-108', 'lining-mdf-132']);
    expect(r.notes.some((n) => n.basis === 'data-gap')).toBe(true);
    expect(r.notes[0].label).toBe('Stated by supplier');
  });

  it('R3: fire doors get fire-rated linings only', () => {
    const r = r3FireLining('fire', DATA.linings);
    expect(r.items.every((l) => l.fireRated)).toBe(true);
    expect(r.notes[0].label).toBe('Industry guidance');
    expect(r3FireLining('internal', DATA.linings).items).toHaveLength(DATA.linings.length);
  });

  it('R4: no confirmed lining gives the "ask in branch" message', () => {
    const r = r4NoLining('internal', { h: 1981, w: 610, t: 35 }, []);
    expect(r.items).toEqual([]);
    expect(r.notes[0].message).toContain('ask in branch');
    expect(r.notes[0].basis).toBe('data-gap');
    // Internal 610, 711 and 2032 x 813 doors have no confirmed lining.
    for (const w of [610, 711]) {
      const o = liningOptions(
        job({
          doorType: 'internal',
          doorId: 'door-plywood-internal',
          sizeIndex: sizeIndex('door-plywood-internal', w),
        }),
      );
      expect(o.confirmed).toEqual([]);
    }
    const tall = liningOptions(
      job({
        doorType: 'internal',
        doorId: 'door-plywood-internal',
        sizeIndex: sizeIndex('door-plywood-internal', 813),
      }),
    );
    expect(tall.confirmed).toEqual([]);
  });

  it('R4b: the wall decides between linings and pre-selects one', () => {
    const fits = r2LiningWidth({ h: 1981, w: 762, t: 35 }).items;
    const block = r4bWallLining('block-100', fits);
    expect(block.preselectedId).toBe('lining-pack-32x138');
    expect(ids(block.items)).toContain('lining-sawn-32x138');
    const stud = r4bWallLining('stud-75', fits);
    expect(ids(stud.items)).toEqual([
      'lining-pack-32x115',
      'lining-sawn-32x115',
      'lining-firecheck-38x115',
    ]);
    expect(ids(stud.others)).toContain('lining-pack-32x138');
  });

  it('R5: external doors get the external frame for their width and height', () => {
    expect(ids(r5ExternalFrame({ h: 2032, w: 813, t: 54 }).items)).toEqual(['frame-hardwood-813']);
    expect(ids(r5ExternalFrame({ h: 1981, w: 762, t: 44 }).items)).toEqual(['frame-hardwood-762']);
  });

  it('R6: fire hinges only, 3 per door', () => {
    const r = r6FireHinges();
    expect(r.items.every((h) => h.fireRated)).toBe(true);
    expect(r.perDoor).toBe(3);
  });

  it('R7: hinges rated below the door, or not rated, are hidden', () => {
    const fire = r6FireHinges().items;
    const ladder = r7HingeWeight(door('door-ladder-fd30'), fire); // 37.5kg
    expect(ids(ladder.items)).toEqual([
      'hinge-fire-c7-102-cp',
      'hinge-fire-c13-100-sss',
      'hinge-fire-eclipse-g13-102-sss',
    ]);
    expect(ids(ladder.items)).not.toContain('hinge-fire-eclipse-g13-102-pb'); // null rating
  });

  it('R8: internal doors get non-fire hinges, 3 or 2 per door; external shows the gap', () => {
    const r = r8InternalHinges('internal');
    expect(r.items.every((h) => !h.fireRated)).toBe(true);
    expect(r.perDoorOptions).toEqual([2, 3]);
    const ext = r8InternalHinges('external');
    expect(ids(ext.items)).toEqual(['hinge-butt-100-cp']);
    expect(ext.notes[0].message).toContain('Suitability for external use not confirmed');
  });

  it('R9: a fire hinge without stated pads gets the pads note', () => {
    expect(r9HingePads(hinge('hinge-fire-c13-100-sss')).notes).toHaveLength(1);
    expect(r9HingePads(hinge('hinge-fire-c7-102-cp')).notes).toHaveLength(0);
  });

  it('R10: function decides the mechanism; external doors are lockable only', () => {
    const r = r10Mechanism('bathroom', DATA.latchesAndLocks);
    expect(r.mechanism).toBe('bathroom');
    expect(r.items.every((i) => i.function === 'bathroom')).toBe(true);
    expect(functionOptions('external')).toEqual(['lockable']);
  });

  it('R11: handles match the mechanism, grouped by family; families without one are hidden', () => {
    const r = r11Handles('bathroom');
    expect(r.families.map((f) => f.family)).toEqual(['Sandal']);
    expect(r11Handles('latch').families.map((f) => f.family)).toEqual([
      'Sandal',
      'Victorian Scroll',
    ]);
  });

  it('R12: fire doors get fire-suitable latches only; none for a lock is a gap', () => {
    const latches = r12FireLatches('fire', r10Mechanism('passage', DATA.latchesAndLocks).items);
    expect(ids(latches.items)).toEqual(['latch-dale-bt-63', 'latch-dale-bt-76']);
    const locks = r12FireLatches('fire', r10Mechanism('lockable', DATA.latchesAndLocks).items);
    expect(locks.items).toEqual([]);
    expect(locks.notes.some((n) => n.basis === 'data-gap')).toBe(true);
  });

  it('R13: a pack skips the handle step, the latch step if included, and subtracts its hinges', () => {
    const e = r13PackEffect(findPack('pack-vscroll-latch-pc'), 3);
    expect(e).toMatchObject({
      skipHandle: true,
      skipLatch: true,
      hingesFromPack: 2,
      extraHingesPerDoor: 1,
    });
    const zenith = r13PackEffect(findPack('pack-zenith-sss'), 3);
    expect(zenith.skipLatch).toBe(false);
    expect(zenith.notes.some((n) => n.basis === 'data-gap')).toBe(true);
  });

  it('R14: no standard or Jigtech packs on fire doors', () => {
    expect(ids(r14FirePacks('fire', DATA.packs).items)).toEqual(['kit-union-fire-sashlock']);
    expect(ids(r14FirePacks('internal', DATA.packs).items)).not.toContain(
      'kit-union-fire-sashlock',
    );
  });

  it('R15: Jigtech packs by thickness, the jig note, and the matching turn set', () => {
    const latchPacks = r10Mechanism('passage', DATA.packs).items;
    const r = r15Jigtech(35, latchPacks);
    expect(ids(r.items)).toContain('pack-jigtech-vecta-sc');
    expect(ids(r.unconfirmed)).toContain('pack-jigtech-riva-pc');
    expect(r.notes[0].message).toContain('Jigtech Pro Kit');
    expect(ids(r15Jigtech(54, latchPacks).items)).not.toContain('pack-jigtech-vecta-sc');
    const turn = r15JigtechTurnSet(findPack('pack-jigtech-solar-privacy-ab')!);
    expect(ids(turn.items)).toEqual(['jigtech-turn-ab']);
  });

  it('R16: fire doors need FD30 strips, 3 per door', () => {
    const r = r16IntumescentStrips(door('door-primed-fd30'));
    expect(ids(r.items)).toEqual(['seal-intumescent-10', 'seal-intumescent-15']);
    expect(r.perDoor).toBe(3);
  });

  it('R17: both strip widths stay, with the fitting-instructions note', () => {
    const r = r17GrooveWidth(DATA.seals);
    expect(r.items).toHaveLength(2);
    expect(r.notes[0].message).toContain('fitting instructions');
    expect(r.notes[0].basis).toBe('data-gap');
  });

  it('R18: closers are optional and hidden when rated below the door', () => {
    const r = r18Closers(door('door-primed-fd30'), { h: 1981, w: 762, t: 44 });
    expect(ids(r.items)).toEqual(['closer-union-size3', 'closer-eclipse-400']);
    expect(r.notes[0].message).toContain('where required');
    const tooWide = r18Closers(door('door-primed-fd30'), { h: 1981, w: 1000, t: 44 });
    expect(ids(tooWide.items)).toEqual(['closer-union-size3']);
  });

  it('R19: the Union kit replaces hinges, lock, handles and closer – only for lockable fire doors', () => {
    const kit = r19FireKit(findPack('kit-union-fire-sashlock'));
    expect(kit.replaces).toEqual(['hinges', 'latch', 'handle', 'closer']);
    const lockable = job({
      doorType: 'fire',
      doorId: 'door-primed-fd30',
      sizeIndex: 0,
      doorFunction: 'lockable',
    });
    expect(ids(packOptions(lockable).confirmed)).toEqual(['kit-union-fire-sashlock']);
    expect(packOptions({ ...lockable, doorFunction: 'passage' }).confirmed).toEqual([]);
    const withKit = { ...lockable, route: 'pack' as const, packId: 'kit-union-fire-sashlock' };
    expect(partsFor(withKit)).toEqual(['route', 'fire']);
    expect(fireOptions(withKit).closerStep).toBe(false);
  });

  it('R20: anything not sold online means "send to branch"', () => {
    expect(r20Outcome([{ name: 'A', buyOnline: true }, { name: 'B' }]).outcome).toBe('basket');
    const r = r20Outcome([{ name: 'A', buyOnline: false }]);
    expect(r.outcome).toBe('branch');
    expect(r.reasons[0]).toContain('isn’t available to buy online');
  });

  it('R21: pack maths with spares', () => {
    expect(r21PackMaths(1, 1, 2)).toEqual({ needed: 1, packs: 1, units: 2, spare: 1 });
  });

  it('R22: fire doors always get the fitting-instructions sentence, never "compliant"', () => {
    expect(r22FireStatement('fire').items).toEqual([R22_SENTENCE]);
    expect(r22FireStatement('internal').items).toEqual([]);
    expect(R22_SENTENCE).not.toMatch(/complian|certified|approved/i);
  });
});

describe('door sizes', () => {
  it('blocks the Mexicano FD30 686mm (35mm thick) size and warns on the Colonial 54mm size', () => {
    const mex = sizeOptions(door('door-mexicano-oak-fd30'));
    expect(mex.find((s) => s.size.w === 686)?.blocked).toBe(true);
    expect(mex.find((s) => s.size.w === 762)?.blocked).toBe(false);
    const col = sizeOptions(door('door-colonial-hardwood')).find((s) => s.size.w === 813);
    expect(col?.blocked).toBe(false);
    expect(col?.warning).toContain('54mm');
  });
});

describe('flow and photos', () => {
  it('always has the same five screens: Job, Door, Lining, Function, Parts list', () => {
    expect(stepsFor()).toEqual(['job', 'door', 'lining', 'function', 'summary']);
  });

  it('has a captured photo for every product, and the label says so', () => {
    const photos = new Set(
      readdirSync(new URL('../../../public/site/img/door-builder/', import.meta.url)).map((f) =>
        f.replace(/\.jpg$/, ''),
      ),
    );
    const products = [
      ...DATA.doors,
      ...DATA.linings,
      ...DATA.hinges,
      ...DATA.latchesAndLocks,
      ...DATA.handles,
      ...DATA.packs,
      ...DATA.jigtechAccessories,
      ...DATA.closers,
      ...DATA.seals,
    ];
    expect(products.filter((p) => !photos.has(p.id)).map((p) => p.id)).toEqual([]);
  });
});

describe('door count', () => {
  // Every line is worked out from the door count, so changing it keeps a full set.
  const fireParts = (doorCount: number) =>
    job({
      doorType: 'fire',
      doorCount,
      doorId: 'door-primed-fd30',
      sizeIndex: 0,
      wall: 'block-100',
      liningId: 'lining-firecheck-38x138',
      // Passage: a fire-suitable latch and its handles, so every part scales.
      doorFunction: 'passage',
      route: 'parts',
      latchId: 'latch-dale-bt-63',
      handleId: 'handle-sandal-latch',
      hingeId: 'hinge-fire-c7-102-cp',
      sealId: 'seal-intumescent-10',
      closerId: 'closer-union-size3',
    });
  const packBuild = (doorCount: number) =>
    job({
      doorType: 'internal',
      doorCount,
      doorId: 'door-hardboard-white',
      sizeIndex: sizeIndex('door-hardboard-white', 762),
      wall: 'block-100',
      liningId: 'lining-pack-32x138',
      doorFunction: 'passage',
      route: 'pack',
      packId: 'pack-vscroll-latch-pc',
      hingeId: 'hinge-butt-75-cp',
      hingesPerDoor: 3,
    });

  it.each([1, 2, 4, 7, 99])('scales every part for %i doors', (n) => {
    for (const build of [fireParts(n), packBuild(n)]) {
      const s = summarise(build);
      const hingesPerDoor = hingeOptions(build).unitsPerDoor;
      for (const l of s.lines) {
        if (l.part === 'Hinges') {
          const packQty = DATA.hinges.find((h) => h.id === l.id)!.packQty;
          expect(l.qty * packQty).toBeGreaterThanOrEqual(n * hingesPerDoor);
          expect(l.qty * packQty - n * hingesPerDoor).toBeLessThan(packQty);
        } else if (l.part === 'Intumescent strip') {
          expect(l.qty).toBe(3 * n);
        } else {
          expect(l.qty, l.part).toBe(n);
        }
      }
    }
    const fire = summarise(fireParts(n)).lines.map((l) => l.part);
    expect(fire).toEqual(
      expect.arrayContaining(['Door', 'Lining', 'Latch', 'Handles', 'Hinges', 'Intumescent strip']),
    );
  });

  it('keeps the total in step with the count', () => {
    const one = summarise(packBuild(1));
    const two = summarise(packBuild(2));
    // Hinges come in packs, so compare without them.
    const noHinges = (t: ReturnType<typeof summarise>) =>
      t.lines.filter((l) => l.part !== 'Hinges').reduce((sum, l) => sum + l.lineExVat, 0);
    expect(noHinges(two)).toBeCloseTo(noHinges(one) * 2, 2);
  });
});

describe('the three acceptance builds', () => {
  it('internal 762 hardboard, block wall, passage, Victorian Scroll pack, 1 door', () => {
    const base = job({
      doorType: 'internal',
      doorId: 'door-hardboard-white',
      sizeIndex: sizeIndex('door-hardboard-white', 762),
      wall: 'block-100',
    });
    expect(liningOptions(base).preselectedId).toBe('lining-pack-32x138');
    const j = {
      ...base,
      liningId: 'lining-pack-32x138',
      doorFunction: 'passage' as const,
      route: 'pack' as const,
      packId: 'pack-vscroll-latch-pc',
      hingeId: 'hinge-butt-75-cp',
    };
    expect(partsFor(j)).toEqual(['route', 'hinges']);
    const s = summarise(j);
    expect(s.lines.find((l) => l.part === 'Hinges')?.qtyDetail).toBe(
      '1 pack of 2 = 2 hinges, 1 spare',
    );
    expect(s.outcome.outcome).toBe('basket');
    expect(s.fireStatement).toBeNull();
  });

  it('primed FD30 762, block wall, lockable, separate parts, 4 doors', () => {
    const j = job({
      doorType: 'fire',
      doorCount: 4,
      doorId: 'door-primed-fd30',
      sizeIndex: 0,
      wall: 'block-100',
      liningId: 'lining-firecheck-38x138',
      doorFunction: 'lockable',
      route: 'parts',
      hingeId: 'hinge-fire-c7-102-cp',
      sealId: 'seal-intumescent-10',
    });
    // No fire-suitable lock captured, so the lock and its handles go to the branch.
    expect(partsFor(j)).toEqual(['route', 'latch', 'hinges', 'fire']);
    const s = summarise(j);
    expect(s.lines.find((l) => l.part === 'Intumescent strip')?.qty).toBe(12);
    expect(s.lines.find((l) => l.part === 'Hinges')?.qtyDetail).toBe(
      '4 packs of 3 = 12 hinges, 0 spare',
    );
    expect(s.fireStatement).toBe(R22_SENTENCE);
    expect(s.notConfirmed.some((n) => n.startsWith('No fire-suitable mortice lock'))).toBe(true);
    expect(s.notConfirmed.some((n) => n.startsWith('Handles: ask in branch'))).toBe(true);
    // 4 × 60.00 + 4 × 31.33 + 4 × 5.05 + 12 × 2.69
    expect(s.totalExVat).toBe(417.8);
    expect(s.totalIncVat).toBe(501.36);
  });

  it('Belize Oak FD30 686: no lining, the R4 message, send to branch', () => {
    const j = job({
      doorType: 'fire',
      doorId: 'door-belize-oak-fd30',
      sizeIndex: sizeIndex('door-belize-oak-fd30', 686),
      wall: 'block-100',
      liningId: 'none',
    });
    const s = summarise(j);
    expect(s.notConfirmed.some((n) => n.startsWith('No confirmed lining found online'))).toBe(true);
    expect(s.outcome.outcome).toBe('branch');
  });
});

// Every combination the builder offers was checked against the raw data
// (18/12/2026); these cover the gaps that audit found.
describe('compatibility', () => {
  const internal = { doorType: 'internal' as const, doorId: 'door-hardboard-white', sizeIndex: 3 };
  const fire = { doorType: 'fire' as const, doorId: 'door-primed-fd30', sizeIndex: 0 };
  const external = { doorType: 'external' as const, doorId: 'door-external-plywood', sizeIndex: 0 };

  it('a Jigtech pack gets no standard mortice latch: the latch is left to the branch', () => {
    const o = latchOptions(
      job({ ...internal, doorFunction: 'passage', route: 'pack', packId: 'pack-jigtech-vecta-sc' }),
    );
    expect(o.items).toEqual([]);
    expect(o.notes.some((n) => n.basis === 'data-gap' && n.message.includes('Jigtech'))).toBe(true);
  });

  it('a pack’s extra hinges match the pack’s own hinges', () => {
    const o = hingeOptions(
      job({ ...internal, doorFunction: 'passage', route: 'pack', packId: 'pack-vscroll-latch-pc' }),
    );
    expect(o.unitsPerDoor).toBe(1);
    expect(o.items.map((h) => h.id)).toEqual(['hinge-butt-75-cp']);
  });

  it('no matching hinge captured: none offered, with the gap and a way out', () => {
    const o = hingeOptions(
      job({ ...internal, doorFunction: 'passage', route: 'pack', packId: 'pack-zenith-sss' }),
    );
    expect(o.items).toEqual([]);
    expect(o.notes.some((n) => n.basis === 'data-gap' && n.message.includes('2 per door'))).toBe(
      true,
    );
    const two = hingeOptions(
      job({
        ...internal,
        doorFunction: 'passage',
        route: 'pack',
        packId: 'pack-zenith-sss',
        hingesPerDoor: 2,
      }),
    );
    expect(two.unitsPerDoor).toBe(0);
  });

  it('without a pack, every non-fire hinge is still offered', () => {
    const o = hingeOptions(job({ ...internal, doorFunction: 'passage', route: 'parts' }));
    expect(o.items.length).toBe(DATA.hinges.filter((h) => !h.fireRated).length);
  });

  it('handles on a fire door are flagged as not stated fire suitable', () => {
    const j = job({
      ...fire,
      doorFunction: 'passage',
      route: 'parts',
      handleId: 'handle-sandal-latch',
    });
    expect(handleOptions(j).notes.some((n) => n.basis === 'data-gap')).toBe(true);
    expect(
      summarise(j).notConfirmed.some((g) => g.includes('not stated as suitable for fire doors')),
    ).toBe(true);
  });

  it('lockable fire door as separate parts: no lock captured, so handles go to the branch too', () => {
    const j = job({ ...fire, doorFunction: 'lockable', route: 'parts' });
    expect(latchOptions(j).items).toEqual([]);
    expect(partsFor(j)).not.toContain('handle');
    expect(summarise(j).notConfirmed.some((g) => g.startsWith('Handles: ask in branch'))).toBe(
      true,
    );
    // The fire door kit is still the way to buy it all.
    expect(packOptions(j).confirmed.map((p) => p.id)).toContain('kit-union-fire-sashlock');
  });

  it('external doors: handles not stated for external use are flagged; Sandal says it is', () => {
    const o = handleOptions(job({ ...external, doorFunction: 'lockable', route: 'parts' }));
    const gap = o.notes.find((n) => n.basis === 'data-gap')!;
    expect(gap.message).toContain('Victorian Scroll');
    expect(gap.message).not.toContain('Sandal');
  });
});
