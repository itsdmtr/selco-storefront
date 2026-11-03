// Public types of the data-access module. Shapes follow Adobe Commerce
// GraphQL (ProductInterface, price_range, stock_status, items/total_count)
// so components port to Hyvä with minimal change. Selco-specific data that
// Adobe Commerce doesn't model lives under explicit `selco_*` keys, which is
// where the D365/integration adapters will plug in (N01–N14).

export type MethodCode = 'collection' | 'delivery';

export interface Money {
  value: number;
  currency: 'GBP';
}

/** Explicit data status for PR-XCT-10. Never infer "unavailable" from null. */
export type DataStatus = 'available' | 'unavailable';

export type AvailabilityStatus =
  | 'in_stock'
  | 'low'
  | 'out_of_stock'
  | 'not_ranged'
  | 'always_available'
  | 'restricted'
  | 'company_level'
  | 'unavailable';

export interface BranchRef {
  id: string;
  code: string;
  name: string;
}

export interface MethodAvailability {
  method: MethodCode;
  status: AvailabilityStatus;
  /** Quantity available to buy after buffer stock; null when not a number we can show. */
  quantity: number | null;
  branch: BranchRef | null;
  /** Can this method be added to the basket right now? */
  buyable: boolean;
}

export interface MethodPrice {
  method: MethodCode;
  exVat: number;
  branch: BranchRef | null;
}

export type SelcoPrice =
  | { status: 'unavailable' }
  | {
      status: 'available';
      /** Best price for this customer (PR-PRC-03), ex. VAT. */
      exVat: number;
      vatRate: number;
      /** Genuine standard price (PR-PRC-11). */
      standardExVat: number;
      /** Why the price is lower than standard (PR-PRC-04); null if it isn't. */
      reason: string | null;
      /** Present only when collection and delivery prices differ (PR-PRC-06). */
      byMethod: MethodPrice[] | null;
    };

export interface ProductItem {
  uid: string;
  sku: string;
  name: string;
  url_key: string;
  small_image: { url: string | null; label: string };
  /** Magento-shaped price (ex. VAT). null when price is unavailable. */
  price_range: {
    minimum_price: { regular_price: Money; final_price: Money; discount: { amount_off: number } };
  } | null;
  /** Magento enum: IN_STOCK if any method is buyable. */
  stock_status: 'IN_STOCK' | 'OUT_OF_STOCK';
  selco_price: SelcoPrice;
  selco_availability: Record<MethodCode, MethodAvailability>;
  selco_attributes: {
    unit_of_measure: string;
    alt_uom: { label: string; per_unit: number } | null;
    is_age_restricted: boolean;
    badge: string | null;
    calculator: string | null;
  };
}

export interface ProductsResult {
  items: ProductItem[];
  total_count: number;
  page_info: { current_page: number; page_size: number; total_pages: number };
}

export type LocationResult =
  | {
      status: 'resolved';
      postcode: string;
      collectionBranch: BranchRef;
      /** null when Selco doesn't deliver to this postcode (PR-LOC-20). */
      deliveryBranch: BranchRef | null;
    }
  | { status: 'invalid' | 'unknown' | 'unavailable'; postcode: string };

/** null location = company-level view (PR-LOC-16). */
export type ShoppingLocation = Extract<LocationResult, { status: 'resolved' }> | null;

export interface CurrentCustomer {
  type: 'diy' | 'trade';
  displayName: string;
  tradeAccount: { accountNumber: string; companyName: string; loyaltyTier: string | null } | null;
}

export type Persona = 'anonymous' | 'diy' | 'trade';
