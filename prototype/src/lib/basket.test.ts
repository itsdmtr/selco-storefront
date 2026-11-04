import { describe, expect, it } from 'vitest';
import { type BasketLine, type DeliveryOption, lineIncVat, moveLine, totals } from './basket';

const standard: DeliveryOption = { id: 'std', label: 'Standard', detail: '', chargeExVat: 15 };

const line = (over: Partial<BasketLine>): BasketLine => ({
  id: 'l1',
  sku: 'TST-1',
  name: 'Sample',
  uom: 'bag',
  method: 'collection',
  qty: 1,
  exVat: 10,
  stock: 100,
  other: { exVat: 11, stock: 50 },
  ...over,
});

describe('basket totals', () => {
  it('splits subtotals by method and adds VAT per unit', () => {
    const t = totals(
      [line({ qty: 2 }), line({ id: 'l2', method: 'delivery', exVat: 4.99, qty: 3 })],
      standard,
      300,
    );
    expect(t.collectionExVat).toBe(20);
    expect(t.deliveryItemsExVat).toBe(14.97);
    expect(t.deliveryChargeExVat).toBe(15);
    expect(t.subtotalExVat).toBe(49.97);
    // 2 × 12.00 + 3 × 5.99 + 18.00 delivery
    expect(t.totalIncVat).toBe(59.97);
    expect(t.vat).toBe(10);
    expect(lineIncVat(line({ exVat: 4.99, qty: 3 }))).toBe(17.97);
  });

  it('measures free delivery on delivery items only (PR-FUL-10)', () => {
    const lines = [
      line({ exVat: 500, qty: 1 }), // collection – doesn't count
      line({ id: 'l2', method: 'delivery', exVat: 100, qty: 1 }),
    ];
    const t = totals(lines, standard, 300);
    expect(t.freeDelivery).toBe(false);
    expect(t.freeDeliveryRemainingExVat).toBe(200);
    expect(t.deliveryChargeExVat).toBe(15);

    const qualified = totals([line({ method: 'delivery', exVat: 300 })], standard, 300);
    expect(qualified.freeDelivery).toBe(true);
    expect(qualified.deliveryChargeExVat).toBe(0);
  });

  it('charges no delivery when nothing is delivered', () => {
    const t = totals([line({})], standard, 300);
    expect(t.deliveryChargeExVat).toBe(0);
    expect(t.freeDeliveryRemainingExVat).toBe(0);
  });

  it('totals promotion savings', () => {
    expect(
      totals([line({ exVat: 5.5, wasExVat: 6.25, qty: 10 })], standard, 300).savingsExVat,
    ).toBe(7.5);
  });

  it('blocks checkout on unknown price, then over-stock, and when empty (PR-XCT-10, PR-LOC-08)', () => {
    expect(totals([], standard, 300).blocked).toBe('empty');
    expect(
      totals([line({ exVat: null }), line({ id: 'l2', qty: 200 })], standard, 300).blocked,
    ).toBe('price');
    expect(totals([line({ qty: 200 })], standard, 300).blocked).toBe('stock');
    expect(totals([line({ stock: null, qty: 200 })], standard, 300).blocked).toBeNull();
  });

  it('leaves unknown-price lines out of the figures rather than guessing', () => {
    const t = totals([line({ exVat: null }), line({ id: 'l2' })], standard, 300);
    expect(t.subtotalExVat).toBe(10);
  });
});

describe('moving a line between methods (PR-FUL-06)', () => {
  it('swaps in the other method’s price and stock', () => {
    const r = moveLine([line({ wasExVat: 12, promotion: 'Offer' })], 'l1');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lines[0]).toMatchObject({
      method: 'delivery',
      exVat: 11,
      stock: 50,
      promotion: undefined,
    });
    expect(r.lines[0]?.other).toEqual({ exVat: 10, stock: 100 });
  });

  it('merges into an existing line for the same product (PR-FUL-04)', () => {
    const r = moveLine([line({ qty: 4 }), line({ id: 'l2', method: 'delivery', qty: 6 })], 'l1');
    expect(r.ok && r.lines).toEqual([
      expect.objectContaining({ id: 'l2', qty: 10, method: 'delivery' }),
    ]);
  });

  it('refuses with the reason when the other method can’t supply (PR-FUL-08)', () => {
    const r = moveLine(
      [line({ other: { exVat: null, stock: 0, blockedReason: 'Age-restricted.' } })],
      'l1',
    );
    expect(r).toEqual({ ok: false, reason: 'Age-restricted.' });
  });
});
