import { describe, expect, it } from 'vitest';
import { addVat, priceDisplay, removeVat } from './vat';

describe('VAT', () => {
  it('adds 20% in whole pence', () => {
    expect(addVat(10)).toBe(12);
    expect(addVat(4.99)).toBe(5.99);
    expect(addVat(0.1)).toBe(0.12);
  });
  it('removes VAT', () => {
    expect(removeVat(12)).toBe(10);
  });
  it('supports other rates (e.g. zero-rated)', () => {
    expect(addVat(10, 0)).toBe(10);
    expect(addVat(10, 0.05)).toBe(10.5);
  });
  it('shows ex. VAT first for trade and inc. VAT first for consumers', () => {
    expect(priceDisplay(10, 'ex')).toMatchObject({
      primary: 10,
      primaryLabel: 'ex. VAT',
      secondary: 12,
    });
    expect(priceDisplay(10, 'inc')).toMatchObject({
      primary: 12,
      primaryLabel: 'inc. VAT',
      secondary: 10,
    });
  });
});
