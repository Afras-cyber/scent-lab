-- Offers: pricing rule, live_offers, create_order with offers, save_offer.
-- The pricing cases match tests/unit/offers.test.ts (keep them in step).
-- Seed prices: AYD-OR-06 1,490 and AYD-OR-12 2,490 (Oud collection),
-- AYD-WM-06 990 (not Oud), AYD-DS-05 4,500 (not Oud).
begin;
select plan(30);

delete from public.offers;

create function pg_temp.price(p_sku text) returns integer language sql as $$
  select op.price_lkr from public.offer_prices(array(select id from public.product_variants where sku = p_sku)) op
$$;
create function pg_temp.offer(p_sku text) returns text language sql as $$
  select op.offer_title from public.offer_prices(array(select id from public.product_variants where sku = p_sku)) op
$$;
create function pg_temp.variant(p_sku text) returns uuid language sql as $$
  select id from public.product_variants where sku = p_sku
$$;

set local role service_role;

-- No offers: list prices.
select is(pg_temp.price('AYD-OR-12'), 2490, 'no offer: the list price');
select is(pg_temp.offer('AYD-OR-12'), null, 'no offer: no offer title');

-- 10% off the Oud collection.
insert into public.offers (slug, title, discount_type, discount_value, scope, ends_at, sort_order)
values ('oud-ten', 'Oud ten', 'percent', 10, 'collections', now() + interval '7 days', 2);
insert into public.offer_collections (offer_id, collection_id)
select o.id, c.id from public.offers o, public.collections c where o.slug = 'oud-ten' and c.slug = 'oud';

select is(pg_temp.price('AYD-OR-12'), 2241, 'percent: round(2490 × 0.9)');
select is(pg_temp.price('AYD-OR-06'), 1341, 'percent: round(1490 × 0.9)');
select is(pg_temp.offer('AYD-OR-12'), 'Oud ten', 'the offer that set the price');
select is(pg_temp.price('AYD-WM-06'), 990, 'products outside the collection keep their price');
select is(
  (select list_price_lkr from public.offer_prices(array[pg_temp.variant('AYD-OR-12')])),
  2490, 'the list price is returned alongside'
);

-- Rs 500 off White Musk.
insert into public.offers (slug, title, discount_type, discount_value, scope, ends_at, sort_order)
values ('musk-500', 'Musk 500', 'fixed', 500, 'products', now() + interval '7 days', 3);
insert into public.offer_products (offer_id, product_id)
select o.id, p.id from public.offers o, public.products p where o.slug = 'musk-500' and p.slug = 'white-musk-attar';

select is(pg_temp.price('AYD-WM-06'), 490, 'fixed: 990 − 500');

-- 20% off everything: the best price wins, discounts never stack.
insert into public.offers (slug, title, discount_type, discount_value, scope, ends_at, sort_order)
values ('all-twenty', 'All twenty', 'percent', 20, 'all', now() + interval '7 days', 4);

select is(pg_temp.price('AYD-OR-12'), 1992, 'best price wins: 20% beats 10%');
select is(pg_temp.offer('AYD-OR-12'), 'All twenty', 'the winning offer is recorded');
select is(pg_temp.price('AYD-WM-06'), 490, 'best price wins: Rs 500 off beats 20% (792)');
select is(pg_temp.price('AYD-DS-05'), 3600, '"all" covers every product');

-- Ties go to the higher priority (lower sort_order).
update public.offers set is_active = false where slug = 'all-twenty';
insert into public.offers (slug, title, discount_type, discount_value, scope, ends_at, sort_order)
values ('royale-249', 'Royale 249', 'fixed', 249, 'products', now() + interval '7 days', 1);
insert into public.offer_products (offer_id, product_id)
select o.id, p.id from public.offers o, public.products p where o.slug = 'royale-249' and p.slug = 'oud-royale';

select is(pg_temp.price('AYD-OR-12'), 2241, 'tie: both give 2,241');
select is(pg_temp.offer('AYD-OR-12'), 'Royale 249', 'tie: the higher priority offer wins');

-- A fixed amount never makes an item free: it skips variants it would zero.
update public.offers set discount_value = 1000 where slug = 'musk-500';
select is(pg_temp.price('AYD-WM-06'), 990, 'fixed amount ≥ price: the offer does not apply');
update public.offers set discount_value = 500 where slug = 'musk-500';

-- Scheduled, ended and switched-off offers do nothing.
insert into public.offers (slug, title, discount_type, discount_value, scope, starts_at, ends_at)
values ('later', 'Later', 'percent', 50, 'all', now() + interval '1 day', now() + interval '2 days'),
       ('over', 'Over', 'percent', 50, 'all', now() - interval '2 days', now() - interval '1 day');
select is(pg_temp.price('AYD-DS-05'), 4500, 'scheduled, ended and inactive offers do nothing');

-- live_offers: live ones in priority order, the next change, covered products.
create temporary table t_live as select public.live_offers() as body;
select is(
  (select jsonb_agg(o ->> 'slug') from t_live, jsonb_array_elements(body -> 'offers') o),
  '["royale-249", "oud-ten", "musk-500"]'::jsonb,
  'live_offers lists live offers by priority'
);
select is(
  (select (body ->> 'next_change_at')::timestamptz from t_live),
  (select starts_at from public.offers where slug = 'later'),
  'next_change_at is the scheduled start (before any end)'
);
select ok(
  (select (o -> 'product_ids') ? (select id::text from public.products where slug = 'oud-royale')
   from t_live, jsonb_array_elements(body -> 'offers') o where o ->> 'slug' = 'oud-ten'),
  'a collections offer lists the products it covers'
);
select is(
  (select o -> 'collection_slugs' from t_live, jsonb_array_elements(body -> 'offers') o where o ->> 'slug' = 'oud-ten'),
  '["oud"]'::jsonb, 'and the collections it names'
);

-- create_order charges the offer price and snapshots it.
-- 1 × Discovery Set (4,500) + 1 × Oud Royale 6ml (1,341 with 10%) = 5,841: free delivery.
-- With 20% off everything: 3,600 + 1,192 = 4,792, under the 5,000 threshold.
update public.offers set is_active = true where slug = 'all-twenty';
create temporary table t_order as
select public.create_order(
  p_idempotency_key => 'offer-test-key-00001',
  p_customer_name => 'Offer Customer',
  p_phone_e164 => '+94771230001',
  p_address_line => '12 Temple Road',
  p_city => 'Kandy',
  p_district => 'Kandy',
  p_payment_method => 'cod',
  p_items => jsonb_build_array(
    jsonb_build_object('variant_id', pg_temp.variant('AYD-DS-05'), 'quantity', 1),
    jsonb_build_object('variant_id', pg_temp.variant('AYD-OR-06'), 'quantity', 1)
  )
) as body;

select is((select (body ->> 'subtotal_lkr')::int from t_order), 4792, 'create_order: subtotal at offer prices');
select is((select (body ->> 'discount_lkr')::int from t_order), 1198, 'create_order: savings = 5,990 − 4,792');
select is((select (body ->> 'delivery_fee_lkr')::int from t_order), 450, 'free delivery is judged on the discounted subtotal');
select is(
  (select row(unit_price_lkr, list_price_lkr, offer_title)::text from public.order_items
   where order_id = (select (body ->> 'order_id')::uuid from t_order) and sku = 'AYD-OR-06'),
  row(1192, 1490, 'All twenty')::text,
  'items snapshot the offer price, list price and offer'
);

-- save_offer
select is(
  (select public.save_offer(null,
    jsonb_build_object('slug', 'wedding-sale', 'title', ' Wedding sale ', 'discount_type', 'fixed',
      'discount_value', 300, 'scope', 'products', 'ends_at', now() + interval '3 days'),
    array[(select id from public.collections where slug = 'oud')],
    array[(select id from public.products where slug = 'oud-royale')],
    null) ->> 'slug'),
  'wedding-sale', 'save_offer creates an offer'
);
select is(
  (select row(title, (select count(*) from public.offer_products op where op.offer_id = o.id),
              (select count(*) from public.offer_collections oc where oc.offer_id = o.id))::text
   from public.offers o where slug = 'wedding-sale'),
  row('Wedding sale', 1, 0)::text,
  'keeps only the list matching the scope, title trimmed'
);
select throws_ok(
  $$select public.save_offer(null, jsonb_build_object('slug', 'empty', 'title', 'Empty', 'discount_type', 'percent',
    'discount_value', 10, 'scope', 'collections', 'ends_at', now() + interval '1 day'), '{}', '{}', null)$$,
  'P0001', 'EMPTY_SCOPE', 'a collections offer needs a collection'
);
select throws_ok(
  $$select public.save_offer(null, jsonb_build_object('slug', 'too-big', 'title', 'Too big', 'discount_type', 'fixed',
    'discount_value', 990, 'scope', 'all', 'ends_at', now() + interval '1 day'), '{}', '{}', null)$$,
  'P0001', 'DISCOUNT_TOO_LARGE', 'a fixed amount must be below every covered price'
);
select throws_ok(
  $$select public.save_offer(null, jsonb_build_object('slug', 'oud-ten', 'title', 'Copy', 'discount_type', 'percent',
    'discount_value', 10, 'scope', 'all', 'ends_at', now() + interval '1 day'), '{}', '{}', null)$$,
  'P0001', 'SLUG_TAKEN', 'slugs are unique'
);

-- The public reaches offers only through the two functions.
reset role;
set local role anon;
select throws_ok('select id from public.offers', '42501', null, 'anon cannot read the offers table');

select * from finish();
rollback;
