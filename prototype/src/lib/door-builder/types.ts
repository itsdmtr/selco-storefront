// Shapes of fixtures/door-builder-data.json (docs/door-builder/). null means
// the source page didn't state the value – never fill it with an assumption.
export type DoorType = 'internal' | 'fire' | 'external';
export type Source = 'product-page' | 'listing';
export type Basis = 'product-page' | 'industry-guidance' | 'derived' | 'data-gap';
/** Mechanism function, as the products name it. */
export type Mechanism = 'latch' | 'bathroom' | 'lock';
/** What the customer asks for (R10). */
export type DoorFunction = 'passage' | 'bathroom' | 'lockable';
/** Wall build-up (R4b). */
export type Wall = 'block-100' | 'stud-75';

interface Product {
  id: string;
  name: string;
  code?: string | null;
  brand?: string | null;
  priceExVat: number;
  listingPriceExVat?: number;
  priceIsFrom?: boolean;
  buyOnline?: boolean;
  url: string;
  source: Source;
  notes?: string;
  flags?: string[];
}

export interface DoorSize {
  h: number;
  w: number;
  t: number;
  code?: string;
  url?: string;
}

export interface Door extends Product {
  type: DoorType;
  fireRating: string | null;
  finish: string;
  construction: string | null;
  sizes: DoorSize[];
  weightKg: number | null;
  certification?: string | null;
  buyOnline: boolean;
  flags: string[];
}

export interface Lining extends Product {
  use: 'internal' | 'external';
  fireRated: boolean;
  suitsDoorWidths: number[] | null;
  suitsDoorHeight: number | null;
  finishedSizeMm?: string | null;
  includesStops?: boolean | null;
  suggestedWall?: string;
}

export interface Hinge extends Product {
  fireRated: boolean;
  fireDoorUse?: string[] | null;
  grade?: string;
  sizeMm: number;
  packQty: number;
  finish: string;
  maxDoorKg: number | null;
  intumescentPadsIncluded?: boolean | null;
}

export interface LatchLock extends Product {
  function: Mechanism;
  sizeMm: number;
  backsetMm: number | null;
  fireDoorSuitable: boolean | null;
  finishes: string[];
}

export interface Handle extends Product {
  family: string;
  function: Mechanism;
  style: string | null;
  finish: string;
  requires: string | null;
}

export interface Pack extends Product {
  system: 'standard' | 'jigtech' | 'fire-kit';
  function: Mechanism;
  finish: string | null;
  contents: Record<string, string | null> | null;
  includesLatch?: boolean | null;
  includesHinges: number | null;
  includesCloser?: boolean;
  doorThicknessMm: number[] | null;
  fireDoorSuitable?: boolean | null;
}

export interface JigtechAccessory extends Product {
  finish?: string;
  backsetMm?: number;
  doorThicknessMm?: number[];
}

export interface Closer extends Product {
  powerSize: string;
  certification: string;
  fireDoorSuitable: boolean;
  maxDoorKg: number | null;
  maxDoorMm: string | null;
}

export interface Seal extends Product {
  widthMm: number;
  thicknessMm: number;
  lengthMm: number;
  fireDoorUse: string[];
}

export interface Rule {
  id: string;
  rule: string;
  basis: Basis;
  source: string;
}

export interface DoorBuilderData {
  meta: { captured: string; warnings: string[] };
  doors: Door[];
  linings: Lining[];
  hinges: Hinge[];
  latchesAndLocks: LatchLock[];
  handles: Handle[];
  packs: Pack[];
  jigtechAccessories: JigtechAccessory[];
  closers: Closer[];
  seals: Seal[];
  rules: Rule[];
  notCaptured: string[];
}

/** One line of "why": which rule, on what basis, and what it means here. */
export interface Note {
  ruleId: string;
  basis: Basis;
  label: string;
  message: string;
}

/** What every rule returns: the items left, and the notes the UI shows. */
export interface RuleResult<T> {
  items: T[];
  notes: Note[];
}

/** The customer's choices so far. */
export interface Job {
  doorType: DoorType | null;
  doorCount: number;
  doorId: string | null;
  /** Index into the door's sizes. */
  sizeIndex: number | null;
  wall: Wall | null;
  /** 'none' = continue without a lining (R4). */
  liningId: string | null;
  doorFunction: DoorFunction | null;
  route: 'pack' | 'parts' | null;
  packId: string | null;
  /** 'none' = continue without one (nothing confirmed, R12). */
  latchId: string | null;
  handleId: string | null;
  hingeId: string | null;
  hingesPerDoor: number;
  sealId: string | null;
  /** Optional (R18). */
  closerId: string | null;
}
