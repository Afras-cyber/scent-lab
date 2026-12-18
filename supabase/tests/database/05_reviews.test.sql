-- submit_review: dispatched or delivered orders only, one review per
-- product per order.
begin;
select plan(10);

set local role service_role;

create temporary table t_order (id uuid);
create temporary table t_product as
select p.id from public.products p join public.product_variants v on v.product_id = p.id
where v.sku = 'AYD-WM-06';

insert into t_order
select (r ->> 'order_id')::uuid
from public.create_order(
  p_idempotency_key => 'test-key-review-00001',
  p_customer_name => 'Review Test',
  p_phone_e164 => '+94771239999',
  p_address_line => '5 Flower Road',
  p_city => 'Colombo 07',
  p_district => 'Colombo',
  p_payment_method => 'cod',
  p_items => jsonb_build_array(jsonb_build_object(
    'variant_id', (select id from public.product_variants where sku = 'AYD-WM-06'), 'quantity', 1))
) as r;

select throws_ok(
  format($$select public.submit_review('%s', '%s', 'Amaya', 5::smallint, 'Lovely soft musk, lasts all day.')$$,
    (select id from t_order), (select id from t_product)),
  'P0001', 'NOT_REVIEWABLE', 'an order that is not dispatched yet cannot be reviewed'
);

-- The review link goes out from dispatch onwards.
select public.update_order_status((select id from t_order), 'pending', 'dispatched', null);

select ok(
  public.submit_review((select id from t_order), (select id from t_product), ' Amaya ', 5::smallint,
    'Lovely soft musk, lasts all day.', null, 'Kandy') ? 'review_id',
  'a dispatched order can be reviewed'
);
select is(
  (select status::text from public.reviews where order_id = (select id from t_order)),
  'pending', 'the review waits for moderation'
);
select is(
  (select is_verified from public.reviews where order_id = (select id from t_order)),
  true, 'the review is verified'
);
select is(
  (select customer_name from public.reviews where order_id = (select id from t_order)),
  'Amaya', 'the name is trimmed'
);
select throws_ok(
  format($$select public.submit_review('%s', '%s', 'Amaya', 4::smallint, 'Second try at a review here.')$$,
    (select id from t_order), (select id from t_product)),
  'P0001', 'ALREADY_REVIEWED', 'one review per product per order'
);
select throws_ok(
  format($$select public.submit_review('%s', '%s', 'Amaya', 4::smallint, 'Not a product in this order.')$$,
    (select id from t_order), (select p.id from public.products p where p.id <> (select id from t_product) limit 1)),
  'P0001', 'NOT_REVIEWABLE', 'only products in the order'
);
select throws_ok(
  format($$select public.submit_review('%s', '%s', 'Amaya', 6::smallint, 'Rating out of range here.')$$,
    (select id from t_order), (select id from t_product)),
  'P0001', 'INVALID_INPUT', 'rating must be 1 to 5'
);

select public.update_order_status((select id from t_order), 'dispatched', 'returned', null);
select throws_ok(
  format($$select public.submit_review('%s', null, 'Amaya', 2::smallint, 'Returned, so no review here.')$$,
    (select id from t_order)),
  'P0001', 'NOT_REVIEWABLE', 'a returned order cannot be reviewed'
);

reset role;

set local role anon;
select throws_ok(
  $$select public.submit_review(gen_random_uuid(), gen_random_uuid(), 'Amaya', 5::smallint, 'Anon should not get here.')$$,
  '42501', null, 'anon cannot call submit_review'
);

reset role;
select * from finish();
rollback;
