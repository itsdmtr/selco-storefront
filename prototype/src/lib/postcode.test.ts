import { describe, expect, it } from 'vitest';
import { isValidUkPostcode, normalisePostcode, outwardCode, postcodeArea } from './postcode';

describe('UK postcodes', () => {
  it.each([
    'SW1A 1AA',
    'sw1a1aa',
    'M1 1AE',
    'B33 8TH',
    'CR2 6XH',
    'DN55 1PT',
    'ZY1 4AB',
    'GIR 0AA',
  ])('accepts %s', (pc) => expect(isValidUkPostcode(pc)).toBe(true));
  it.each(['', '12345', 'QA1 1AA', 'SW1A1A', 'SW1A 1AAA', 'ABC'])('rejects %s', (pc) =>
    expect(isValidUkPostcode(pc)).toBe(false),
  );
  it('normalises spacing and case', () => {
    expect(normalisePostcode('  zy14ab ')).toBe('ZY1 4AB');
  });
  it('extracts outward code and area', () => {
    expect(outwardCode('zy14ab')).toBe('ZY1');
    expect(postcodeArea('ZY12 4AB')).toBe('ZY');
  });
});
