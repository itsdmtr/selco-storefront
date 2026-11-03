-- Fictional seed data for the Layer A prototype. NOT Selco data.
-- * Products, SKUs (TST-*), branches and prices are invented.
-- * Postcodes use the non-existent 'ZY' area: valid UK format, obviously fake.
-- * Personas use the reserved .test domain. No personal data of any kind.
-- * Persona password is a local-only test value (also in prototype/.env.example).

-- ---------------------------------------------------------------------------
-- Fulfilment methods
-- ---------------------------------------------------------------------------
insert into public.fulfilment_methods (code, label, sort_order) values
  ('collection', 'Click and collect', 1),
  ('delivery', 'Delivery', 2);

-- ---------------------------------------------------------------------------
-- Branches (fictional) and postcode stand-ins
-- ---------------------------------------------------------------------------
insert into public.branches (id, code, name, address_line1, town, postcode, latitude, longitude, opening_hours, is_trade_counter, services, delivery_lead_time_days) values
  ('b0000000-0000-4000-8000-000000000001', 'NGT', 'Northgate Trade Centre', '1 Sample Way', 'Sampleton', 'ZY1 1AA', 53.000000, -1.500000,
   '{"mon":{"open":"07:00","close":"17:00"},"tue":{"open":"07:00","close":"17:00"},"wed":{"open":"07:00","close":"17:00"},"thu":{"open":"07:00","close":"17:00"},"fri":{"open":"07:00","close":"17:00"},"sat":{"open":"08:00","close":"12:00"},"sun":null}',
   true, '{"Timber cutting","Paint mixing"}', null),
  ('b0000000-0000-4000-8000-000000000002', 'RVD', 'Riverside Depot', '2 Example Road', 'Sampleton', 'ZY2 2BB', 53.040000, -1.460000,
   '{"mon":{"open":"06:30","close":"17:00"},"tue":{"open":"06:30","close":"17:00"},"wed":{"open":"06:30","close":"17:00"},"thu":{"open":"06:30","close":"17:00"},"fri":{"open":"06:30","close":"17:00"},"sat":null,"sun":null}',
   true, '{"Timber cutting"}', 2),
  ('b0000000-0000-4000-8000-000000000003', 'HSY', 'Hillside Yard', '3 Placeholder Lane', 'Testbury', 'ZY3 3DD', 53.120000, -1.620000,
   '{"mon":{"open":"07:00","close":"17:00"},"tue":{"open":"07:00","close":"17:00"},"wed":{"open":"07:00","close":"17:00"},"thu":{"open":"07:00","close":"17:00"},"fri":{"open":"07:00","close":"17:00"},"sat":{"open":"08:00","close":"12:00"},"sun":null}',
   true, '{"Paint mixing","Key cutting"}', null),
  ('b0000000-0000-4000-8000-000000000004', 'EFB', 'Eastfield Branch', '4 Dummy Street', 'Mockford', 'ZY4 4EE', 52.950000, -1.300000,
   '{"mon":{"open":"07:00","close":"17:00"},"tue":{"open":"07:00","close":"17:00"},"wed":{"open":"07:00","close":"17:00"},"thu":{"open":"07:00","close":"17:00"},"fri":{"open":"07:00","close":"17:00"},"sat":{"open":"08:00","close":"12:00"},"sun":null}',
   true, '{}', null);

insert into public.postcode_districts (outward_code, latitude, longitude) values
  ('ZY1', 53.005000, -1.505000),
  ('ZY2', 53.035000, -1.455000),
  ('ZY3', 53.115000, -1.615000),
  ('ZY4', 52.955000, -1.305000),
  ('ZY9', 53.400000, -2.000000);

-- ZY1 collects from Northgate but is delivered from Riverside: demonstrates
-- different branches per method (PR-LOC-02, PR-PRC-06). ZY9 is not covered
-- (PR-LOC-20).
insert into public.delivery_coverage (outward_code, branch_id) values
  ('ZY1', 'b0000000-0000-4000-8000-000000000002'),
  ('ZY2', 'b0000000-0000-4000-8000-000000000002'),
  ('ZY3', 'b0000000-0000-4000-8000-000000000003'),
  ('ZY4', 'b0000000-0000-4000-8000-000000000004');

-- ---------------------------------------------------------------------------
-- Categories (three levels, PR-NAV-01)
-- ---------------------------------------------------------------------------
insert into public.categories (id, parent_id, name, url_key, position) values
  ('c0000000-0000-4000-8000-000000000001', null, 'Building materials', 'building-materials', 1),
  ('c0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'Cement and aggregates', 'cement-and-aggregates', 1),
  ('c0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000002', 'Cement', 'cement', 1),
  ('c0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000001', 'Bricks and blocks', 'bricks-and-blocks', 2),
  ('c0000000-0000-4000-8000-000000000005', null, 'Timber and sheet', 'timber-and-sheet', 2),
  ('c0000000-0000-4000-8000-000000000006', null, 'Tools', 'tools', 3);

-- ---------------------------------------------------------------------------
-- Products – each one exercises a different PRD state
-- ---------------------------------------------------------------------------
insert into public.products (id, sku, name, url_key, category_id, unit_of_measure, alt_uom, alt_uom_per_unit, is_age_restricted, always_available_for_delivery, buffer_stock, badge, calculator, attributes) values
  ('a0000000-0000-4000-8000-000000000001', 'TST-10001', 'Sample cement 25 kg', 'sample-cement-25kg', 'c0000000-0000-4000-8000-000000000003', 'bag', null, null, false, false, 0, 'Offer', 'concrete', '{"weight_kg":25}'),
  ('a0000000-0000-4000-8000-000000000002', 'TST-10002', 'Sample sharp sand 20 kg', 'sample-sharp-sand-20kg', 'c0000000-0000-4000-8000-000000000002', 'bag', null, null, false, false, 0, null, null, '{"weight_kg":20}'),
  ('a0000000-0000-4000-8000-000000000003', 'TST-10003', 'Sample facing brick', 'sample-facing-brick', 'c0000000-0000-4000-8000-000000000004', 'each', null, null, false, false, 0, null, 'brick', '{}'),
  ('a0000000-0000-4000-8000-000000000004', 'TST-10004', 'Sample solvent cleaner 1 L', 'sample-solvent-cleaner-1l', 'c0000000-0000-4000-8000-000000000006', 'each', null, null, true, false, 0, null, null, '{}'),
  ('a0000000-0000-4000-8000-000000000005', 'TST-10005', 'Sample C24 timber 47 × 100 mm × 4.8 m', 'sample-c24-47x100-4800', 'c0000000-0000-4000-8000-000000000005', 'length', null, null, false, false, 0, null, null, '{"length_m":4.8}'),
  ('a0000000-0000-4000-8000-000000000006', 'TST-10006', 'Sample brick line 76 m', 'sample-brick-line-76m', 'c0000000-0000-4000-8000-000000000006', 'roll', 'm', 76, false, false, 0, null, null, '{}'),
  ('a0000000-0000-4000-8000-000000000007', 'TST-10007', 'Sample rapid-set cement 20 kg', 'sample-rapid-set-cement-20kg', 'c0000000-0000-4000-8000-000000000003', 'bag', null, null, false, true, 0, null, null, '{"weight_kg":20}'),
  ('a0000000-0000-4000-8000-000000000008', 'TST-10008', 'Sample OSB board 18 mm', 'sample-osb-18mm', 'c0000000-0000-4000-8000-000000000005', 'sheet', null, null, false, false, 5, null, null, '{}'),
  ('a0000000-0000-4000-8000-000000000009', 'TST-10009', 'Sample brick trowel', 'sample-brick-trowel', 'c0000000-0000-4000-8000-000000000006', 'each', null, null, false, false, 0, null, null, '{}');

-- Range: facing brick is not sold at Northgate or Riverside (PR-LOC-06).
insert into public.branch_range (branch_id, product_id)
select b.id, p.id
from public.branches b cross join public.products p
where not (p.sku = 'TST-10003' and b.code in ('NGT', 'RVD'));

-- ---------------------------------------------------------------------------
-- Prices (ex. VAT). Standard price + one branch price (PR-PRC-06).
-- ---------------------------------------------------------------------------
insert into public.prices (product_id, branch_id, list_price_ex_vat, vat_rate, promotion_label) values
  ('a0000000-0000-4000-8000-000000000001', null, 6.25, 0.200, null),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 5.95, 0.200, 'Branch offer at Northgate Trade Centre'),
  ('a0000000-0000-4000-8000-000000000002', null, 3.40, 0.200, null),
  ('a0000000-0000-4000-8000-000000000003', null, 0.85, 0.200, null),
  ('a0000000-0000-4000-8000-000000000004', null, 8.99, 0.200, null),
  ('a0000000-0000-4000-8000-000000000005', null, 9.80, 0.200, null),
  ('a0000000-0000-4000-8000-000000000006', null, 6.50, 0.200, null),
  ('a0000000-0000-4000-8000-000000000007', null, 11.20, 0.200, null),
  ('a0000000-0000-4000-8000-000000000008', null, 24.00, 0.200, null),
  ('a0000000-0000-4000-8000-000000000009', null, 14.50, 0.200, null);

-- ---------------------------------------------------------------------------
-- Stock per branch per method. Delivery stock sits at the delivery branch.
-- ---------------------------------------------------------------------------
insert into public.stock (product_id, branch_id, fulfilment_method, quantity, status)
select r.product_id, r.branch_id, m.code, 40, 'in_stock'::public.stock_status
from public.branch_range r cross join public.fulfilment_methods m;

-- Low stock (trowel at Northgate).
update public.stock set quantity = 3, status = 'low'
where product_id = 'a0000000-0000-4000-8000-000000000009' and branch_id = 'b0000000-0000-4000-8000-000000000001';
-- Out of stock for delivery at Riverside (sharp sand) – collection only.
update public.stock set quantity = 0, status = 'out_of_stock'
where product_id = 'a0000000-0000-4000-8000-000000000002' and branch_id = 'b0000000-0000-4000-8000-000000000002' and fulfilment_method = 'delivery';
-- Rapid-set cement out everywhere, but Always Available for Delivery (PR-LOC-10).
update public.stock set quantity = 0, status = 'out_of_stock'
where product_id = 'a0000000-0000-4000-8000-000000000007';
-- OSB: 4 in stock with a buffer of 5 → unavailable to buy, never "−1" (PR-LOC-18).
update public.stock set quantity = 4, status = 'low'
where product_id = 'a0000000-0000-4000-8000-000000000008';
-- Feed failure at Eastfield for timber (PR-XCT-10).
update public.stock set quantity = 0, status = 'unavailable'
where product_id = 'a0000000-0000-4000-8000-000000000005' and branch_id = 'b0000000-0000-4000-8000-000000000004';

-- ---------------------------------------------------------------------------
-- Personas (Supabase Auth). Local-only test credentials.
-- ---------------------------------------------------------------------------
insert into public.trade_accounts (id, account_number, company_name, loyalty_tier) values
  ('d0000000-0000-4000-8000-000000000001', 'TEST-000123', 'Sample Builders Ltd (fictional)', 'Silver (placeholder)');

insert into public.account_prices (trade_account_id, product_id, price_ex_vat) values
  ('d0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 5.50),
  ('d0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 8.90),
  ('d0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000008', 21.50);

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
values
  ('00000000-0000-0000-0000-000000000000', 'e0000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'trade.builder@example.test', extensions.crypt('proto-1dcd270f6227', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"persona":"trade"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'e0000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'diy.homeowner@example.test', extensions.crypt('proto-1dcd270f6227', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"persona":"diy"}', now(), now(), '', '', '', '');

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, 'email', jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), now(), now(), now()
from auth.users u where u.email in ('trade.builder@example.test', 'diy.homeowner@example.test');

insert into public.customers (id, customer_type, trade_account_id, display_name, default_collection_branch_id, default_delivery_postcode) values
  ('e0000000-0000-4000-8000-000000000001', 'trade', 'd0000000-0000-4000-8000-000000000001', 'Test Trade Builder', 'b0000000-0000-4000-8000-000000000001', 'ZY1 4AB'),
  ('e0000000-0000-4000-8000-000000000002', 'diy', null, 'Test DIY Homeowner', 'b0000000-0000-4000-8000-000000000003', 'ZY3 7CD');

-- Project list, basket with mixed fulfilment, and one mixed order (PR-FUL-03/04/09).
insert into public.project_lists (id, customer_id, name) values
  ('f0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'Sample extension job');
insert into public.project_list_items (project_list_id, product_id, quantity) values
  ('f0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 20),
  ('f0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 12);

insert into public.baskets (id, customer_id) values
  ('f1000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001');
insert into public.basket_lines (basket_id, product_id, fulfilment_method, branch_id, quantity) values
  ('f1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'collection', 'b0000000-0000-4000-8000-000000000001', 10),
  ('f1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'delivery', 'b0000000-0000-4000-8000-000000000002', 30),
  ('f1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 'delivery', 'b0000000-0000-4000-8000-000000000002', 20);

insert into public.orders (id, reference, customer_id, status, placed_at, channel, subtotal_ex_vat, vat_total, total_inc_vat) values
  ('f2000000-0000-4000-8000-000000000001', 'TST-ORD-000001', 'e0000000-0000-4000-8000-000000000001', 'completed', '2026-10-14 09:30:00+01', 'online', 233.00, 46.60, 279.60);
insert into public.order_lines (order_id, product_id, fulfilment_method, branch_id, quantity, unit_price_ex_vat, vat_rate) values
  ('f2000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'collection', 'b0000000-0000-4000-8000-000000000001', 10, 5.50, 0.200),
  ('f2000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 'delivery', 'b0000000-0000-4000-8000-000000000002', 20, 8.90, 0.200);
