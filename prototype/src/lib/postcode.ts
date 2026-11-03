// UK postcode helpers (format validation only – not existence).
// Pattern after the UK Government Data Standards postcode format.
const POSTCODE =
  /^(GIR ?0AA|[A-PR-UWYZ]([0-9]{1,2}|[A-HK-Y][0-9]([0-9ABEHMNPRV-Y])?|[0-9][A-HJKPSTUW]) ?[0-9][ABD-HJLNP-UW-Z]{2})$/i;

/** Uppercases, trims and inserts the single space before the inward code. */
export function normalisePostcode(input: string): string {
  const compact = input.replace(/\s+/g, '').toUpperCase();
  if (compact.length < 5) return compact;
  return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
}

export function isValidUkPostcode(input: string): boolean {
  return POSTCODE.test(normalisePostcode(input));
}

/** "ZY1 4AB" → "ZY1" */
export function outwardCode(input: string): string {
  return normalisePostcode(input).split(' ')[0] ?? '';
}

/** "ZY1 4AB" → "ZY" – the postcode area used for delivery coverage (PR-LOC-19). */
export function postcodeArea(input: string): string {
  return outwardCode(input).replace(/[0-9].*$/, '');
}
