import { describe, expect, it } from 'vitest';
import { bestPrice, evaluateAvailability, type AvailabilityInput } from './rules';

const base: AvailabilityInput = {
  method: 'collection',
  ranged: true,
  stock: { quantity: 40, status: 'in_stock' },
  bufferStock: 0,
  alwaysAvailableForDelivery: false,
  ageRestricted: false,
};

describe('evaluateAvailability', () => {
  it('in stock', () =>
    expect(evaluateAvailability(base)).toEqual({ status: 'in_stock', quantity: 40 }));
  it('low at or below threshold', () =>
    expect(evaluateAvailability({ ...base, stock: { quantity: 3, status: 'in_stock' } })).toEqual({
      status: 'low',
      quantity: 3,
    }));
  it('not ranged is not out of stock (PR-LOC-06)', () =>
    expect(evaluateAvailability({ ...base, ranged: false }).status).toBe('not_ranged'));
  it('missing stock is unavailable, never zero (PR-XCT-10)', () =>
    expect(evaluateAvailability({ ...base, stock: undefined })).toEqual({
      status: 'unavailable',
      quantity: null,
    }));
  it('feed failure is unavailable', () =>
    expect(
      evaluateAvailability({ ...base, stock: { quantity: 0, status: 'unavailable' } }).status,
    ).toBe('unavailable'));
  it('buffer at or above stock shows out of stock, not negative (PR-LOC-18)', () =>
    expect(
      evaluateAvailability({ ...base, stock: { quantity: 4, status: 'low' }, bufferStock: 5 }),
    ).toEqual({ status: 'out_of_stock', quantity: 0 }));
  it('buffer reduces quantity', () =>
    expect(
      evaluateAvailability({ ...base, stock: { quantity: 20, status: 'in_stock' }, bufferStock: 5 })
        .quantity,
    ).toBe(15));
  it('always available for delivery only when ranged (PR-LOC-10)', () => {
    const oos = { quantity: 0, status: 'out_of_stock' } as const;
    expect(
      evaluateAvailability({
        ...base,
        method: 'delivery',
        stock: oos,
        alwaysAvailableForDelivery: true,
      }).status,
    ).toBe('always_available');
    expect(
      evaluateAvailability({
        ...base,
        method: 'collection',
        stock: oos,
        alwaysAvailableForDelivery: true,
      }).status,
    ).toBe('out_of_stock');
    expect(
      evaluateAvailability({
        ...base,
        method: 'delivery',
        ranged: false,
        alwaysAvailableForDelivery: true,
      }).status,
    ).toBe('not_ranged');
  });
  it('age-restricted items are collection only (PR-FUL-08)', () => {
    expect(evaluateAvailability({ ...base, method: 'delivery', ageRestricted: true }).status).toBe(
      'restricted',
    );
    expect(
      evaluateAvailability({ ...base, method: 'collection', ageRestricted: true }).status,
    ).toBe('in_stock');
  });
  it('simulated failure wins', () =>
    expect(evaluateAvailability({ ...base, simulateUnavailable: true }).status).toBe(
      'unavailable',
    ));
});

describe('bestPrice', () => {
  const standard = { exVat: 6.25, vatRate: 0.2 };
  it('standard only – no reason', () =>
    expect(bestPrice({ standard })).toMatchObject({
      exVat: 6.25,
      standardExVat: 6.25,
      reason: null,
    }));
  it('picks the lowest mechanism and explains it (PR-PRC-03/04)', () =>
    expect(
      bestPrice({
        standard,
        branch: { exVat: 5.95, label: 'Branch offer' },
        account: { exVat: 5.5 },
      }),
    ).toMatchObject({
      exVat: 5.5,
      reason: 'Your trade account price',
    }));
  it('never shows a higher account price than the branch price', () =>
    expect(
      bestPrice({
        standard,
        branch: { exVat: 5.0, label: 'Branch offer' },
        account: { exVat: 5.5 },
      }),
    ).toMatchObject({
      exVat: 5.0,
      reason: 'Branch offer',
    }));
  it('missing standard price is unavailable, not £0 (PR-XCT-10)', () =>
    expect(bestPrice({ standard: undefined })).toEqual({ status: 'unavailable' }));
});
