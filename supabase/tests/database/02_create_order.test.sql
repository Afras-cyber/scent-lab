-- create_order and record_payment run as the server (service_role).
begin;
select plan(34);

-- The seed's sample offer would change these prices; 10_offers covers offers.
delete from public.offers;
-- Every product type counts here; 13_product_types covers the types.
update public.site_settings set value = '["decant", "full_bottle", "miniature", "pocket"]'
where key = 'free_delivery_types';

set local role service_role;

create temporary table t_variants as
select v.id, v.price_lkr, v.stock, p.slug
from public.product_variants v
join public.products p on p.id = v.product_id
where v.sku in ('AYD-OR-12', 'AYD-WM-06', 'AYD-RO-12', 'AYD-DS-05');

create temporary table t_result (name text primary key, body jsonb);

-- Happy path: 2 × Oud Royale 12ml (2,490) + 1 × White Musk 6ml (990), Kandy (fee 450).
insert into t_result
select 'first', public.create_order(
  p_idempotency_key => 'test-key-0000000001',
  p_customer_name => 'Test Customer',
  p_phone_e164 => '+94771234567',
  p_address_line => '12 Temple Road',
  p_city => 'Kandy',
  p_district => 'Kandy',
  p_payment_method => 'cod',
  p_items => jsonb_build_array(
    jsonb_build_object('variant_id', (select id from t_variants where slug = 'oud-royale'), 'quantity', 1),
    jsonb_build_object('variant_id', (select id from t_variants where slug = 'white-musk-attar'), 'quantity', 1),
    jsonb_build_object('variant_id', (select id from t_variants where slug = 'oud-royale'), 'quantity', 1)
  )
);

select is((select (body ->> 'subtotal_lkr')::int from t_result where name = 'first'), 2 * 2490 + 990, 'subtotal uses database prices');
select is((select (body ->> 'delivery_fee_lkr')::int from t_result where name = 'first'), 0, 'free delivery at or over the threshold');
select is((select (body ->> 'total_lkr')::int from t_result where name = 'first'), 5970, 'total = subtotal + fee');
select ok((select body ->> 'code' from t_result where name = 'first') ~ '^AYD-\d+$', 'order code looks like AYD-10001');
select is((select (body ->> 'created')::boolean from t_result where name = 'first'), true, 'first call creates the order');

select is(
  (select count(*) from public.order_items where order_id = (select (body ->> 'order_id')::uuid from t_result where name = 'first')),
  2::bigint,
  'duplicate variant lines are merged'
);
select is(
  (select stock from public.product_variants where sku = 'AYD-OR-12'),
  (select stock - 2 from t_variants where slug = 'oud-royale'),
  'stock is reduced'
);
select is(
  (select status::text from public.order_events where order_id = (select (body ->> 'order_id')::uuid from t_result where name = 'first')),
  'pending',
  'first timeline event is pending'
);

-- Idempotent replay returns the same order without creating another.
insert into t_result
select 'replay', public.create_order(
  p_idempotency_key => 'test-key-0000000001',
  p_customer_name => 'Test Customer',
  p_phone_e164 => '+94771234567',
  p_address_line => '12 Temple Road',
  p_city => 'Kandy',
  p_district => 'Kandy',
  p_payment_method => 'cod',
  p_items => jsonb_build_array(jsonb_build_object('variant_id', (select id from t_variants where slug = 'oud-royale'), 'quantity', 1))
);
select is((select body ->> 'code' from t_result where name = 'replay'), (select body ->> 'code' from t_result where name = 'first'), 'replay returns the same order code');
select is((select (body ->> 'created')::boolean from t_result where name = 'replay'), false, 'replay reports created = false');

-- Below the threshold the district fee applies.
insert into t_result
select 'small', public.create_order(
  p_idempotency_key => 'test-key-0000000002',
  p_customer_name => 'Small Order',
  p_phone_e164 => '+94771234568',
  p_address_line => '1 Galle Road',
  p_city => 'Colombo 03',
  p_district => 'Colombo',
  p_payment_method => 'bank_transfer',
  p_items => jsonb_build_array(jsonb_build_object('variant_id', (select id from t_variants where slug = 'white-musk-attar'), 'quantity', 1)),
  p_slip_path => 'slips/00000000-0000-4000-8000-000000000002/slip.webp',
  p_whatsapp_e164 => '+94771234568'
);
select is((select (body ->> 'delivery_fee_lkr')::int from t_result where name = 'small'), 350, 'Colombo fee applies under the threshold');
select is(
  (select payment_status::text from public.orders where id = (select (body ->> 'order_id')::uuid from t_result where name = 'small')),
  'awaiting_verification',
  'bank transfer orders await verification'
);

select is(
  (select delivery_method::text from public.orders where id = (select (body ->> 'order_id')::uuid from t_result where name = 'small')),
  'courier', 'courier is the default delivery method'
);
select is(
  (select whatsapp_e164 from public.orders where id = (select (body ->> 'order_id')::uuid from t_result where name = 'small')),
  null, 'a WhatsApp number equal to the phone is not stored twice'
);
select is(
  (select product_slug from public.order_items where order_id = (select (body ->> 'order_id')::uuid from t_result where name = 'small')),
  'white-musk-attar', 'items keep a snapshot of the product slug'
);

-- Bank transfers need the slip.
select throws_ok(
  format(
    $$select public.create_order('test-key-0000000007', 'No Slip', '+94771234569', '1 Main Street', 'Galle', 'Galle', 'bank_transfer', '[{"variant_id": "%s", "quantity": 1}]')$$,
    (select id from t_variants where slug = 'white-musk-attar')
  ),
  'P0001', 'INVALID_INPUT', 'bank transfer without a slip is rejected'
);
select throws_ok(
  format(
    $$select public.create_order('test-key-0000000008', 'Bad Slip', '+94771234569', '1 Main Street', 'Galle', 'Galle', 'bank_transfer', '[{"variant_id": "%s", "quantity": 1}]', p_slip_path => '../other/slip.webp')$$,
    (select id from t_variants where slug = 'white-musk-attar')
  ),
  'P0001', 'INVALID_INPUT', 'a slip path outside slips/ is rejected'
);

-- Store pickup is not offered.
select throws_ok(
  format(
    $$select public.create_order('test-key-0000000009', 'Pickup', '+94771234569', '1 Main Street', 'Galle', 'Galle', 'cod', '[{"variant_id": "%s", "quantity": 1}]', p_delivery_method => 'pickup')$$,
    (select id from t_variants where slug = 'white-musk-attar')
  ),
  'P0001', 'DELIVERY_METHOD_UNAVAILABLE', 'store pickup is refused'
);

-- Flash: refused while off, and in districts without Flash.
select throws_ok(
  format(
    $$select public.create_order('test-key-0000000010', 'Flash Off', '+94771234569', '1 Main Street', 'Kegalle', 'Kegalle', 'cod', '[{"variant_id": "%s", "quantity": 1}]', p_delivery_method => 'flash')$$,
    (select id from t_variants where slug = 'white-musk-attar')
  ),
  'P0001', 'DELIVERY_METHOD_UNAVAILABLE', 'flash is refused while it is switched off'
);

update public.site_settings set value = '{"enabled": true, "hours": "11 AM – 6:30 PM", "pickupArea": "Mawanella"}' where key = 'flash_delivery';
update public.delivery_zones set flash_available = true where district = 'Kegalle';

select throws_ok(
  format(
    $$select public.create_order('test-key-0000000011', 'Flash Far', '+94771234569', '1 Main Street', 'Galle', 'Galle', 'cod', '[{"variant_id": "%s", "quantity": 1}]', p_delivery_method => 'flash')$$,
    (select id from t_variants where slug = 'white-musk-attar')
  ),
  'P0001', 'DELIVERY_METHOD_UNAVAILABLE', 'flash is refused in a district without it'
);

insert into t_result
select 'flash', public.create_order(
  p_idempotency_key => 'test-key-0000000012',
  p_customer_name => 'Flash Order',
  p_phone_e164 => '+94771234570',
  p_address_line => '3 Main Street',
  p_city => 'Mawanella',
  p_district => 'Kegalle',
  p_payment_method => 'cod',
  p_delivery_method => 'flash',
  p_items => jsonb_build_array(jsonb_build_object('variant_id', (select id from t_variants where slug = 'white-musk-attar'), 'quantity', 1))
);
select is((select (body ->> 'delivery_fee_lkr')::int from t_result where name = 'flash'), 0, 'flash delivery has no fee');
select is(
  (select delivery_method::text from public.orders where id = (select (body ->> 'order_id')::uuid from t_result where name = 'flash')),
  'flash', 'the delivery method is stored'
);

-- Free delivery switched off: the courier fee applies over the threshold too.
update public.site_settings set value = 'false' where key = 'free_delivery_enabled';
insert into t_result
select 'no-free', public.create_order(
  p_idempotency_key => 'test-key-0000000013',
  p_customer_name => 'No Free',
  p_phone_e164 => '+94771234571',
  p_address_line => '12 Temple Road',
  p_city => 'Kandy',
  p_district => 'Kandy',
  p_payment_method => 'cod',
  p_items => jsonb_build_array(jsonb_build_object('variant_id', (select id from t_variants where slug = 'oud-royale'), 'quantity', 3))
);
select is((select (body ->> 'delivery_fee_lkr')::int from t_result where name = 'no-free'), 450, 'with free delivery off the district fee applies');

-- Handling charges: COD only, and free delivery doesn't remove them.
update public.site_settings set value = 'true' where key = 'free_delivery_enabled';
update public.site_settings set value = '{"enabled": true, "fee": 150}' where key = 'cod_handling';
insert into t_result
select 'cod-handling', public.create_order(
  p_idempotency_key => 'test-key-0000000014',
  p_customer_name => 'Cash Customer',
  p_phone_e164 => '+94771234572',
  p_address_line => '12 Temple Road',
  p_city => 'Kandy',
  p_district => 'Kandy',
  p_payment_method => 'cod',
  p_items => jsonb_build_array(jsonb_build_object('variant_id', (select id from t_variants where slug = 'oud-royale'), 'quantity', 3))
);
select is((select (body ->> 'delivery_fee_lkr')::int from t_result where name = 'cod-handling'), 0, 'free delivery still waives the courier fee');
select is((select (body ->> 'handling_fee_lkr')::int from t_result where name = 'cod-handling'), 150, 'COD pays the handling charges');
select is((select (body ->> 'total_lkr')::int from t_result where name = 'cod-handling'), 3 * 2490 + 150, 'total includes the handling charges');

insert into t_result
select 'bank-handling', public.create_order(
  p_idempotency_key => 'test-key-0000000015',
  p_customer_name => 'Bank Customer',
  p_phone_e164 => '+94771234573',
  p_address_line => '12 Temple Road',
  p_city => 'Kandy',
  p_district => 'Kandy',
  p_payment_method => 'bank_transfer',
  p_slip_path => 'slips/00000000-0000-4000-8000-000000000015/slip.webp',
  p_items => jsonb_build_array(jsonb_build_object('variant_id', (select id from t_variants where slug = 'white-musk-attar'), 'quantity', 1))
);
select is((select (body ->> 'handling_fee_lkr')::int from t_result where name = 'bank-handling'), 0, 'bank transfers pay no handling charges');

update public.site_settings set value = '{"enabled": false, "fee": 150}' where key = 'cod_handling';
insert into t_result
select 'handling-off', public.create_order(
  p_idempotency_key => 'test-key-0000000016',
  p_customer_name => 'Cash Customer',
  p_phone_e164 => '+94771234572',
  p_address_line => '12 Temple Road',
  p_city => 'Kandy',
  p_district => 'Kandy',
  p_payment_method => 'cod',
  p_items => jsonb_build_array(jsonb_build_object('variant_id', (select id from t_variants where slug = 'white-musk-attar'), 'quantity', 1))
);
select is((select (body ->> 'handling_fee_lkr')::int from t_result where name = 'handling-off'), 0, 'no handling charges while switched off');

-- Rejections.
select throws_ok(
  format(
    $$select public.create_order('test-key-0000000003', 'No Stock', '+94771234569', '1 Main Street', 'Galle', 'Galle', 'cod', '[{"variant_id": "%s", "quantity": 1}]')$$,
    (select id from t_variants where slug = 'oud-rose-attar')
  ),
  'P0001', 'INSUFFICIENT_STOCK', 'out-of-stock variant is rejected'
);
select throws_ok(
  format(
    $$select public.create_order('test-key-0000000004', 'Far Away', '+94771234569', '1 Main Street', 'Atlantis', 'Atlantis', 'cod', '[{"variant_id": "%s", "quantity": 1}]')$$,
    (select id from t_variants where slug = 'white-musk-attar')
  ),
  'P0001', 'UNKNOWN_DISTRICT', 'unknown district is rejected'
);
select throws_ok(
  $$select public.create_order('test-key-0000000005', 'Bad Input', '+94771234569', '1 Main Street', 'Galle', 'Galle', 'cod', '[{"variant_id": "not-a-uuid", "quantity": 1}]')$$,
  'P0001', 'INVALID_INPUT', 'malformed variant id is rejected'
);
select throws_ok(
  format(
    $$select public.create_order('test-key-0000000006', 'Too Many', '+94771234569', '1 Main Street', 'Galle', 'Galle', 'cod', '[{"variant_id": "%s", "quantity": 21}]')$$,
    (select id from t_variants where slug = 'white-musk-attar')
  ),
  'P0001', 'INVALID_INPUT', 'quantity over the per-line limit is rejected'
);

-- record_payment: full payment marks the order paid.
insert into t_result
select 'payment', public.record_payment(
  p_order_id => (select (body ->> 'order_id')::uuid from t_result where name = 'first'),
  p_amount_lkr => 5970,
  p_method => 'cod',
  p_recorded_by => null
);
select is((select body ->> 'payment_status' from t_result where name = 'payment'), 'paid', 'full payment marks the order paid');
select is((select (body ->> 'paid_lkr')::int from t_result where name = 'payment'), 5970, 'paid amount is summed');

reset role;
select * from finish();
rollback;
