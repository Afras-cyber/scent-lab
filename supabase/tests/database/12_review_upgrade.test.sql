-- Shop reviews (no product), the WhatsApp columns and the reviews bucket.
begin;
select plan(8);

set local role service_role;

create temporary table t_order (id uuid);

insert into t_order
select (r ->> 'order_id')::uuid
from public.create_order(
  p_idempotency_key => 'test-key-shop-review-1',
  p_customer_name => 'Shop Review Test',
  p_phone_e164 => '+94771238888',
  p_address_line => '7 Lake Road',
  p_city => 'Kandy',
  p_district => 'Kandy',
  p_payment_method => 'cod',
  p_items => jsonb_build_array(jsonb_build_object(
    'variant_id', (select id from public.product_variants where sku = 'AYD-WM-06'), 'quantity', 1))
) as r;

select throws_ok(
  format($$select public.submit_review('%s', null, 'Nimal', 5::smallint, 'Fast delivery and kind service.')$$,
    (select id from t_order)),
  'P0001', 'NOT_REVIEWABLE', 'a shop review also needs a delivered order'
);

select public.update_order_status((select id from t_order), 'pending', 'delivered', null);

select ok(
  public.submit_review((select id from t_order), null, 'Nimal', 5::smallint,
    'Fast delivery and kind service.') ? 'review_id',
  'a delivered order can leave a shop review'
);
select is(
  (select source from public.reviews where order_id = (select id from t_order) and product_id is null),
  'website', 'customer reviews come from the website'
);
select throws_ok(
  format($$select public.submit_review('%s', null, 'Nimal', 4::smallint, 'A second shop review here.')$$,
    (select id from t_order)),
  'P0001', 'ALREADY_REVIEWED', 'one shop review per order'
);

select throws_ok(
  $$insert into public.reviews (product_id, customer_name, rating, body, source, audio_path)
    values (null, 'Sara', 5, 'Voice note without a length.', 'whatsapp', 'x/y.m4a')$$,
  '23514', null, 'a voice note needs its length'
);

-- An approved staff-added shop review with a voice note.
insert into public.reviews (product_id, customer_name, rating, body, source, audio_path, audio_seconds, status, approved_at)
values (null, 'Sara', 5, 'Loved the packing and the scent.', 'whatsapp', 'r1/a.m4a', 42, 'approved', now());

reset role;
set local role anon;

select is(
  (select audio_seconds from public.reviews where customer_name = 'Sara' and product_id is null),
  42::smallint, 'anon reads the voice note length of an approved review'
);
select is(
  (select count(*)::int from public.reviews where customer_name = 'Nimal'),
  0, 'pending shop reviews stay hidden'
);

reset role;

select is(
  (select public from storage.buckets where id = 'reviews'),
  true, 'the reviews bucket is public'
);

select * from finish();
rollback;
