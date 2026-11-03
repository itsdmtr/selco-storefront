// Catalogue queries. Returns Adobe Commerce GraphQL-shaped results so the
// swap to `products(filter: …)` GraphQL / D365 adapters is local to this file.
// Query failures become explicit "unavailable" states (PR-XCT-10) – never
// throws to the UI and never substitutes a fallback value.
import { supabase } from './client';
import { BUYABLE, bestPrice, evaluateAvailability } from './rules';
import { isSimulated, simulatedLatency } from './simulate';
import type {
  BranchRef,
  MethodAvailability,
  MethodCode,
  MethodPrice,
  ProductItem,
  ProductsResult,
  SelcoPrice,
  ShoppingLocation,
} from './types';

const METHODS: MethodCode[] = ['collection', 'delivery'];

export async function getProducts(location: ShoppingLocation): Promise<ProductsResult> {
  await simulatedLatency();
  const db = supabase();

  const products = await db
    .from('products')
    .select(
      'id, sku, name, url_key, unit_of_measure, alt_uom, alt_uom_per_unit, is_age_restricted, always_available_for_delivery, buffer_stock, badge, calculator',
    )
    .order('sku');
  if (products.error) throw new Error(`Catalogue unavailable: ${products.error.message}`);

  const branchFor: Record<MethodCode, BranchRef | null> = {
    collection: location?.collectionBranch ?? null,
    delivery: location?.deliveryBranch ?? null,
  };
  const branchIds = [
    ...new Set(
      Object.values(branchFor)
        .filter(Boolean)
        .map((b) => b!.id),
    ),
  ];

  const [prices, accountPrices, range, stock] = await Promise.all([
    db.from('prices').select('product_id, branch_id, list_price_ex_vat, vat_rate, promotion_label'),
    // RLS returns only the signed-in trade account's prices (none for anon/DIY).
    db.from('account_prices').select('product_id, price_ex_vat'),
    location
      ? db.from('branch_range').select('branch_id, product_id').in('branch_id', branchIds)
      : db.from('branch_range').select('branch_id, product_id'),
    location
      ? db
          .from('stock')
          .select('product_id, branch_id, fulfilment_method, quantity, status')
          .in('branch_id', branchIds)
      : db.from('stock').select('product_id, branch_id, fulfilment_method, quantity, status'),
  ]);

  const priceDown = !!prices.error || isSimulated('price-unavailable');
  const stockDown = !!stock.error || !!range.error || isSimulated('stock-unavailable');

  const items: ProductItem[] = products.data.map((p) => {
    // ---- Price (PR-PRC-01/03/06) -------------------------------------------
    let selcoPrice: SelcoPrice = { status: 'unavailable' };
    if (!priceDown) {
      const rows = prices.data!.filter((r) => r.product_id === p.id);
      const standardRow = rows.find((r) => r.branch_id === null);
      const account = accountPrices.data?.find((r) => r.product_id === p.id);
      const priceFor = (branch: BranchRef | null) => {
        const branchRow = branch ? rows.find((r) => r.branch_id === branch.id) : undefined;
        return bestPrice({
          standard: standardRow
            ? {
                exVat: Number(standardRow.list_price_ex_vat),
                vatRate: Number(standardRow.vat_rate),
              }
            : undefined,
          branch: branchRow
            ? { exVat: Number(branchRow.list_price_ex_vat), label: branchRow.promotion_label }
            : undefined,
          account: account ? { exVat: Number(account.price_ex_vat) } : undefined,
        });
      };
      const perMethod = METHODS.map((m) => ({
        method: m,
        branch: branchFor[m],
        result: priceFor(branchFor[m]),
      }));
      const known = perMethod.filter((x) => x.result.status === 'available');
      if (known.length) {
        const lowest = known.reduce((a, b) =>
          (b.result as { exVat: number }).exVat < (a.result as { exVat: number }).exVat ? b : a,
        );
        const r = lowest.result as Extract<ReturnType<typeof bestPrice>, { status: 'available' }>;
        const distinct = new Set(known.map((x) => (x.result as { exVat: number }).exVat));
        const byMethod: MethodPrice[] | null =
          distinct.size > 1
            ? known.map((x) => ({
                method: x.method,
                exVat: (x.result as { exVat: number }).exVat,
                branch: x.branch,
              }))
            : null;
        selcoPrice = { ...r, byMethod };
      }
    }

    // ---- Availability per method (PR-LOC-05/08/09/16) ------------------------
    const availability = Object.fromEntries(
      METHODS.map((method): [MethodCode, MethodAvailability] => {
        const branch = branchFor[method];
        if (!location) {
          // PR-LOC-16: no location → company-level position.
          if (stockDown)
            return [
              method,
              { method, status: 'unavailable', quantity: null, branch: null, buyable: false },
            ];
          if (method === 'delivery' && p.is_age_restricted)
            return [
              method,
              { method, status: 'restricted', quantity: null, branch: null, buyable: false },
            ];
          const total = stock
            .data!.filter(
              (s) =>
                s.product_id === p.id &&
                s.fulfilment_method === method &&
                s.status !== 'unavailable',
            )
            .reduce((sum, s) => sum + Math.max(0, s.quantity - p.buffer_stock), 0);
          return [
            method,
            {
              method,
              status: total > 0 ? 'company_level' : 'out_of_stock',
              quantity: null,
              branch: null,
              buyable: false,
            },
          ];
        }
        if (!branch) {
          // Postcode not delivered to (PR-LOC-20).
          return [
            method,
            { method, status: 'not_ranged', quantity: null, branch: null, buyable: false },
          ];
        }
        const ranged =
          !stockDown && range.data!.some((r) => r.branch_id === branch.id && r.product_id === p.id);
        const row = stockDown
          ? undefined
          : stock.data!.find(
              (s) =>
                s.product_id === p.id &&
                s.branch_id === branch.id &&
                s.fulfilment_method === method,
            );
        const { status, quantity } = evaluateAvailability({
          method,
          ranged: stockDown ? true : ranged,
          stock: row ? { quantity: row.quantity, status: row.status } : undefined,
          bufferStock: p.buffer_stock,
          alwaysAvailableForDelivery: p.always_available_for_delivery,
          ageRestricted: p.is_age_restricted,
          simulateUnavailable: stockDown,
        });
        // PR-XCT-10 / ADR 0010: never buyable with an unknown price.
        const buyable = BUYABLE.has(status) && selcoPrice.status === 'available';
        return [method, { method, status, quantity, branch, buyable }];
      }),
    ) as Record<MethodCode, MethodAvailability>;

    const money = (value: number) => ({ value, currency: 'GBP' as const });
    return {
      uid: p.id,
      sku: p.sku,
      name: p.name,
      url_key: p.url_key,
      small_image: { url: null, label: p.name },
      price_range:
        selcoPrice.status === 'available'
          ? {
              minimum_price: {
                regular_price: money(selcoPrice.standardExVat),
                final_price: money(selcoPrice.exVat),
                discount: {
                  amount_off: Math.round((selcoPrice.standardExVat - selcoPrice.exVat) * 100) / 100,
                },
              },
            }
          : null,
      stock_status: Object.values(availability).some((a) => a.buyable)
        ? 'IN_STOCK'
        : 'OUT_OF_STOCK',
      selco_price: selcoPrice,
      selco_availability: availability,
      selco_attributes: {
        unit_of_measure: p.unit_of_measure,
        alt_uom:
          p.alt_uom && p.alt_uom_per_unit
            ? { label: p.alt_uom, per_unit: Number(p.alt_uom_per_unit) }
            : null,
        is_age_restricted: p.is_age_restricted,
        badge: p.badge,
        calculator: p.calculator,
      },
    };
  });

  // PR-LOC-06: items not ranged at either branch sink below ranged ones.
  const notRangedAnywhere = (i: ProductItem) =>
    METHODS.every((m) => i.selco_availability[m].status === 'not_ranged');
  items.sort((a, b) => Number(notRangedAnywhere(a)) - Number(notRangedAnywhere(b)));

  return {
    items,
    total_count: items.length,
    page_info: { current_page: 1, page_size: items.length, total_pages: 1 },
  };
}
