-- Minimal trade-commerce model for the Layer A prototype (ADR 0002).
-- Shaped around the PRD epics, NOT Adobe Commerce's schema. In production D365
-- is the source of price, promotions, range, stock, orders and invoices.
-- Prototype data only – never a production database.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

-- 'unavailable' = the value could not be retrieved (PR-XCT-10). It is NOT the
-- same as out of stock and must never be shown as a quantity.
create type public.stock_status as enum ('in_stock', 'low', 'out_of_stock', 'unavailable');
create type public.customer_type as enum ('diy', 'trade');
create type public.order_status as enum ('placed', 'processing', 'ready', 'dispatched', 'completed', 'cancelled');

-- ---------------------------------------------------------------------------
-- Fulfilment (PR-FUL-11: a lookup table, not a boolean, so drop ship etc. can
-- be added without structural rework)
-- ---------------------------------------------------------------------------
create table public.fulfilment_methods (
  code text primary key check (code ~ '^[a-z_]+$'),
  label text not null,
  sort_order int not null default 0
);
comment on table public.fulfilment_methods is 'PR-FUL-11. Extensible fulfilment methods (collection, delivery; drop ship later).';

-- ---------------------------------------------------------------------------
-- Location (PR-LOC)
-- ---------------------------------------------------------------------------
create table public.branches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  address_line1 text not null,
  town text not null,
  postcode text not null,
  latitude numeric(9, 6) not null,
  longitude numeric(9, 6) not null,
  -- { "mon": { "open": "07:00", "close": "17:00" }, ..., "sun": null }
  opening_hours jsonb not null default '{}'::jsonb,
  is_trade_counter boolean not null default true,
  services text[] not null default '{}',           -- PR-LOC-12
  delivery_lead_time_days int check (delivery_lead_time_days >= 0), -- PR-CHK-06; null = standard
  created_at timestamptz not null default now()
);
comment on table public.branches is 'Fictional branches. PR-LOC-02, PR-LOC-12, PR-CMS-03, PR-CHK-06.';

-- Stand-in for postcode geolocation (Google geolocation in production, E28).
create table public.postcode_districts (
  outward_code text primary key,
  latitude numeric(9, 6) not null,
  longitude numeric(9, 6) not null
);
comment on table public.postcode_districts is 'Fake geocodes for fictional ZY outward codes. Stand-in for postcode geolocation.';

-- Which branch delivers to which outward code (PR-LOC-19, integration need N08).
create table public.delivery_coverage (
  outward_code text primary key references public.postcode_districts (outward_code),
  branch_id uuid not null references public.branches (id)
);
comment on table public.delivery_coverage is 'PR-LOC-19/20. Outward codes not listed here are not delivered to.';
create index on public.delivery_coverage (branch_id);

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories (id),
  name text not null,
  url_key text not null unique,
  position int not null default 0
);
comment on table public.categories is 'Any depth (PR-NAV-01).';
create index on public.categories (parent_id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  url_key text not null unique,
  category_id uuid not null references public.categories (id),
  description text,
  attributes jsonb not null default '{}'::jsonb,
  unit_of_measure text not null default 'each',
  pack_size numeric(10, 3) not null default 1 check (pack_size > 0),
  alt_uom text,                                       -- parity PS-CAT-10, e.g. 'm'
  alt_uom_per_unit numeric(10, 3) check (alt_uom_per_unit > 0),
  image_placeholder text not null default 'placeholder',
  is_age_restricted boolean not null default false,   -- PR-FUL-08
  always_available_for_delivery boolean not null default false, -- PR-LOC-10
  buffer_stock int not null default 0 check (buffer_stock >= 0), -- PR-LOC-18
  badge text,                                         -- PR-PRC-09
  calculator text,                                    -- PR-PDP-02
  check ((alt_uom is null) = (alt_uom_per_unit is null))
);
create index on public.products (category_id);

-- Ranged = the branch sells it, independent of stock (PR-LOC-05–07, N10).
create table public.branch_range (
  branch_id uuid not null references public.branches (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  primary key (branch_id, product_id)
);
create index on public.branch_range (product_id);

-- ---------------------------------------------------------------------------
-- Pricing (PR-PRC). Prices are ex. VAT; VAT is applied for display.
-- branch_id null = standard (company-level) price; a branch row overrides it.
-- ---------------------------------------------------------------------------
create table public.prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  branch_id uuid references public.branches (id) on delete cascade,
  list_price_ex_vat numeric(10, 2) not null check (list_price_ex_vat >= 0),
  vat_rate numeric(4, 3) not null default 0.200 check (vat_rate between 0 and 1),
  promotion_label text,                               -- reason shown to customer (PR-PRC-04)
  unique nulls not distinct (product_id, branch_id)
);
create index on public.prices (branch_id);

-- ---------------------------------------------------------------------------
-- Customers and accounts
-- ---------------------------------------------------------------------------
create table public.trade_accounts (
  id uuid primary key default gen_random_uuid(),
  -- Placeholder D365-style account number. Fictional format; real format TBC.
  account_number text not null unique check (account_number ~ '^TEST-[0-9]{6}$'),
  company_name text not null,
  loyalty_tier text
);

-- Trade/account price per product (PR-PRC-01, N01).
create table public.account_prices (
  trade_account_id uuid not null references public.trade_accounts (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  price_ex_vat numeric(10, 2) not null check (price_ex_vat >= 0),
  primary key (trade_account_id, product_id)
);
create index on public.account_prices (product_id);

create table public.customers (
  id uuid primary key references auth.users (id) on delete cascade,
  customer_type public.customer_type not null,
  trade_account_id uuid references public.trade_accounts (id),
  display_name text not null,
  default_collection_branch_id uuid references public.branches (id), -- PR-LOC-17
  default_delivery_postcode text,                                     -- PR-LOC-17
  created_at timestamptz not null default now(),
  check ((customer_type = 'trade') = (trade_account_id is not null))
);
create index on public.customers (trade_account_id);
create index on public.customers (default_collection_branch_id);

-- ---------------------------------------------------------------------------
-- Stock per branch AND per method (PR-LOC-08/09, N07)
-- ---------------------------------------------------------------------------
create table public.stock (
  product_id uuid not null references public.products (id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete cascade,
  fulfilment_method text not null references public.fulfilment_methods (code),
  quantity int not null default 0 check (quantity >= 0),
  status public.stock_status not null,
  updated_at timestamptz not null default now(),
  primary key (product_id, branch_id, fulfilment_method)
);
create index on public.stock (branch_id);
create index on public.stock (fulfilment_method);

-- ---------------------------------------------------------------------------
-- Project lists, baskets, orders
-- ---------------------------------------------------------------------------
create table public.project_lists (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);
create index on public.project_lists (customer_id);

create table public.project_list_items (
  project_list_id uuid not null references public.project_lists (id) on delete cascade,
  product_id uuid not null references public.products (id),
  quantity int not null default 1 check (quantity > 0),
  primary key (project_list_id, product_id)
);
create index on public.project_list_items (product_id);

create table public.baskets (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null unique references public.customers (id) on delete cascade,
  updated_at timestamptz not null default now()
);

-- Fulfilment is a property of the line (PR-FUL-03); the same product may
-- appear once per method (PR-FUL-04).
create table public.basket_lines (
  id uuid primary key default gen_random_uuid(),
  basket_id uuid not null references public.baskets (id) on delete cascade,
  product_id uuid not null references public.products (id),
  fulfilment_method text not null references public.fulfilment_methods (code),
  branch_id uuid not null references public.branches (id),
  quantity int not null check (quantity > 0),
  unique (basket_id, product_id, fulfilment_method)
);
create index on public.basket_lines (product_id);
create index on public.basket_lines (branch_id);
create index on public.basket_lines (fulfilment_method);

-- One reference per purchase however it is fulfilled (PR-FUL-09).
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid not null references public.customers (id),
  status public.order_status not null default 'placed',
  placed_at timestamptz not null default now(),
  channel text not null default 'online' check (channel in ('online', 'branch')), -- PR-ACC-01
  subtotal_ex_vat numeric(10, 2) not null,
  vat_total numeric(10, 2) not null,
  total_inc_vat numeric(10, 2) not null
);
create index on public.orders (customer_id);

create table public.order_lines (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  fulfilment_method text not null references public.fulfilment_methods (code),
  branch_id uuid not null references public.branches (id),
  quantity int not null check (quantity > 0),
  unit_price_ex_vat numeric(10, 2) not null,
  vat_rate numeric(4, 3) not null
);
create index on public.order_lines (order_id);
create index on public.order_lines (product_id);
create index on public.order_lines (branch_id);
create index on public.order_lines (fulfilment_method);
