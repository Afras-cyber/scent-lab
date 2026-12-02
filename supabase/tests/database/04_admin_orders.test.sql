-- update_order_status and the record_payment balance check, as the server.
begin;
select plan(13);

set local role service_role;

create temporary table t_order (id uuid, code text);

-- 2 × White Musk 6ml (990), Colombo (fee 350): total 2,330.
insert into t_order
select (r ->> 'order_id')::uuid, r ->> 'code'
from public.create_order(
  p_idempotency_key => 'test-key-admin-000001',
  p_customer_name => 'Admin Test',
  p_phone_e164 => '+94771230000',
  p_address_line => '5 Flower Road',
  p_city => 'Colombo 07',
  p_district => 'Colombo',
  p_payment_method => 'cod',
  p_items => jsonb_build_array(jsonb_build_object(
    'variant_id', (select id from public.product_variants where sku = 'AYD-WM-06'), 'quantity', 2))
) as r;

create temporary table t_stock as
select stock from public.product_variants where sku = 'AYD-WM-06';

-- Forward moves, including a skipped step.
select is(
  public.update_order_status((select id from t_order), 'pending', 'confirmed', null, 'Called the customer') ->> 'status',
  'confirmed', 'pending → confirmed'
);
select is(
  (select note from public.order_events where order_id = (select id from t_order) and status = 'confirmed'),
  'Called the customer', 'the note is kept on the timeline event'
);
select is(
  public.update_order_status((select id from t_order), 'confirmed', 'dispatched', null) ->> 'status',
  'dispatched', 'steps can be skipped'
);

-- Rejections.
select throws_ok(
  format($$select public.update_order_status('%s', 'confirmed', 'delivered', null)$$, (select id from t_order)),
  'P0001', 'STATUS_CHANGED', 'a stale status is rejected'
);
select throws_ok(
  format($$select public.update_order_status('%s', 'dispatched', 'packed', null)$$, (select id from t_order)),
  'P0001', 'INVALID_TRANSITION', 'going back is rejected'
);
select throws_ok(
  format($$select public.update_order_status('%s', 'dispatched', 'cancelled', null)$$, (select id from t_order)),
  'P0001', 'INVALID_TRANSITION', 'a dispatched order cannot be cancelled'
);
select throws_ok(
  $$select public.update_order_status(gen_random_uuid(), 'pending', 'confirmed', null)$$,
  'P0001', 'ORDER_NOT_FOUND', 'unknown order is rejected'
);

-- Payments: no more than the balance.
select throws_ok(
  format($$select public.record_payment('%s', 2331, 'cod', null)$$, (select id from t_order)),
  'P0001', 'AMOUNT_EXCEEDS_BALANCE', 'more than the total is rejected'
);
select is(
  public.record_payment((select id from t_order), 1000, 'cod', null) ->> 'payment_status',
  'unpaid', 'a part payment leaves the order unpaid'
);
select is(
  public.record_payment((select id from t_order), 1330, 'cod', null) ->> 'payment_status',
  'paid', 'the rest marks it paid'
);
select throws_ok(
  format($$select public.record_payment('%s', 1, 'cod', null)$$, (select id from t_order)),
  'P0001', 'AMOUNT_EXCEEDS_BALANCE', 'a paid order takes no more payments'
);

-- Cancelling puts the stock back.
update t_order set id = (r ->> 'order_id')::uuid
from public.create_order(
  p_idempotency_key => 'test-key-admin-000002',
  p_customer_name => 'Cancel Test',
  p_phone_e164 => '+94771230001',
  p_address_line => '5 Flower Road',
  p_city => 'Colombo 07',
  p_district => 'Colombo',
  p_payment_method => 'cod',
  p_items => jsonb_build_array(jsonb_build_object(
    'variant_id', (select id from public.product_variants where sku = 'AYD-WM-06'), 'quantity', 3))
) as r;
select public.update_order_status((select id from t_order), 'pending', 'cancelled', null);
select is(
  (select stock from public.product_variants where sku = 'AYD-WM-06'),
  (select stock from t_stock), 'cancelling restores the stock'
);

reset role;

set local role anon;
select throws_ok(
  $$select public.update_order_status(gen_random_uuid(), 'pending', 'confirmed', null)$$,
  '42501', null, 'anon cannot call update_order_status'
);

reset role;
select * from finish();
rollback;
