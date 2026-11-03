// UK formatting helpers. Always use these – never format prices or dates by hand.
export const LOCALE = 'en-GB';
export const CURRENCY = 'GBP';

const gbp = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY });
const ukDate = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Europe/London',
});
const integer = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** £1,234.50 */
export function formatPrice(amount: number): string {
  if (!Number.isFinite(amount)) throw new TypeError('formatPrice: amount must be a finite number');
  return gbp.format(amount);
}

/** DD/MM/YYYY in UK time. Accepts a Date or an ISO string. */
export function formatDate(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) throw new TypeError('formatDate: invalid date');
  return ukDate.format(date);
}

/** 1,250 */
export function formatQuantity(value: number): string {
  return integer.format(value);
}
