import { describe, expect, it } from 'vitest';
import { formatDate, formatPrice, formatQuantity } from './format';

describe('formatPrice', () => {
  it('formats GBP in en-GB', () => {
    expect(formatPrice(1234.5)).toBe('£1,234.50');
    expect(formatPrice(0)).toBe('£0.00');
  });
  it('rejects non-finite values so unavailable prices are never shown as £NaN', () => {
    expect(() => formatPrice(Number.NaN)).toThrow(TypeError);
  });
});

describe('formatDate', () => {
  it('uses DD/MM/YYYY', () => {
    expect(formatDate('2026-11-03T12:00:00Z')).toBe('03/11/2026');
  });
  it('uses UK time near midnight', () => {
    expect(formatDate('2026-06-30T23:30:00Z')).toBe('01/07/2026');
  });
});

describe('formatQuantity', () => {
  it('groups thousands', () => {
    expect(formatQuantity(1250)).toBe('1,250');
  });
});
