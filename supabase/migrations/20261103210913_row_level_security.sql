-- Row Level Security on every table (CLAUDE.md, ADR 0002).
-- Personas:
--   anon           – logged-out visitor: catalogue, prices (standard/branch), stock
--   authenticated  – DIY customer: + own customer row, lists, basket, orders
--   authenticated with a trade account – + own trade account and account prices

-- Helpers live in a schema PostgREST doesn't expose.
create schema if not exists private;
grant usage on schema private to anon, authenticated;

create or replace function private.current_trade_account_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.trade_account_id from public.customers c where c.id = (select auth.uid())
$$;
revoke all on function private.current_trade_account_id() from public;
grant execute on function private.current_trade_account_id() to anon, authenticated;

-- Enable RLS everywhere.
alter table public.fulfilment_methods enable row level security;
alter table public.branches enable row level security;
alter table public.postcode_districts enable row level security;
alter table public.delivery_coverage enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.branch_range enable row level security;
alter table public.prices enable row level security;
alter table public.trade_accounts enable row level security;
alter table public.account_prices enable row level security;
alter table public.customers enable row level security;
alter table public.stock enable row level security;
alter table public.project_lists enable row level security;
alter table public.project_list_items enable row level security;
alter table public.baskets enable row level security;
alter table public.basket_lines enable row level security;
alter table public.orders enable row level security;
alter table public.order_lines enable row level security;

-- Public catalogue: readable by everyone, writable by no client role.
create policy "catalogue readable" on public.fulfilment_methods for select to anon, authenticated using (true);
create policy "catalogue readable" on public.branches for select to anon, authenticated using (true);
create policy "catalogue readable" on public.postcode_districts for select to anon, authenticated using (true);
create policy "catalogue readable" on public.delivery_coverage for select to anon, authenticated using (true);
create policy "catalogue readable" on public.categories for select to anon, authenticated using (true);
create policy "catalogue readable" on public.products for select to anon, authenticated using (true);
create policy "catalogue readable" on public.branch_range for select to anon, authenticated using (true);
create policy "catalogue readable" on public.prices for select to anon, authenticated using (true);
create policy "catalogue readable" on public.stock for select to anon, authenticated using (true);

-- Trade persona only: own account and own account prices.
create policy "own trade account" on public.trade_accounts
  for select to authenticated
  using (id = (select private.current_trade_account_id()));

create policy "own account prices" on public.account_prices
  for select to authenticated
  using (trade_account_id = (select private.current_trade_account_id()));

-- Any signed-in customer: own records.
create policy "own customer row" on public.customers
  for select to authenticated using (id = (select auth.uid()));
create policy "update own customer row" on public.customers
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "own project lists" on public.project_lists
  for all to authenticated
  using (customer_id = (select auth.uid()))
  with check (customer_id = (select auth.uid()));

create policy "own project list items" on public.project_list_items
  for all to authenticated
  using (exists (
    select 1 from public.project_lists l
    where l.id = project_list_id and l.customer_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.project_lists l
    where l.id = project_list_id and l.customer_id = (select auth.uid())
  ));

create policy "own basket" on public.baskets
  for all to authenticated
  using (customer_id = (select auth.uid()))
  with check (customer_id = (select auth.uid()));

create policy "own basket lines" on public.basket_lines
  for all to authenticated
  using (exists (
    select 1 from public.baskets b
    where b.id = basket_id and b.customer_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.baskets b
    where b.id = basket_id and b.customer_id = (select auth.uid())
  ));

-- Orders are read-only from the client (placement would be server-side).
create policy "own orders" on public.orders
  for select to authenticated using (customer_id = (select auth.uid()));

create policy "own order lines" on public.order_lines
  for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and o.customer_id = (select auth.uid())
  ));
