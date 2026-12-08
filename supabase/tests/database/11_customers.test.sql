-- Customers: linked by phone from every order, summaries count delivered
-- orders only, and the browser can't read any of it.
begin;
select plan(14);

set local role service_role;

create temporary table t_orders (n integer, id uuid);

-- Two orders from one phone, one from another. White Musk 6ml (990) ×1,
-- Colombo (fee 350): total 1,340.
create function pg_temp.place(p_key text, p_name text, p_phone text, p_email text)
returns uuid language sql as $$
  select (public.create_order(
    p_idempotency_key => p_key,
    p_customer_name => p_name,
    p_phone_e164 => p_phone,
    p_address_line => '5 Flower Road',
    p_city => 'Colombo 07',
    p_district => 'Colombo',
    p_payment_method => 'cod',
    p_email => p_email,
    p_items => jsonb_build_array(jsonb_build_object(
      'variant_id', (select id from public.product_variants where sku = 'AYD-WM-06'), 'quantity', 1))
  ) ->> 'order_id')::uuid;
$$;

insert into t_orders values (1, pg_temp.place('test-key-customer-0001', 'Nimal Perera', '+94771110001', 'nimal@example.lk'));
select is(
  (select count(*)::integer from public.customers where phone_e164 = '+94771110001'),
  1, 'the first order creates the customer'
);
select is(
  (select customer_id from public.orders where id = (select id from t_orders where n = 1)),
  (select id from public.customers where phone_e164 = '+94771110001'),
  'the order is linked to the customer'
);

insert into t_orders values (2, pg_temp.place('test-key-customer-0002', 'Nimal P.', '+94771110001', null));
select is(
  (select count(*)::integer from public.customers where phone_e164 = '+94771110001'),
  1, 'a second order with the same phone reuses the customer'
);
select is(
  (select name from public.customers where phone_e164 = '+94771110001'),
  'Nimal P.', 'the latest name wins'
);
select is(
  (select email from public.customers where phone_e164 = '+94771110001'),
  'nimal@example.lk', 'an order without an email keeps the one on file'
);

insert into t_orders values (3, pg_temp.place('test-key-customer-0003', 'Kamala Silva', '+94771110002', null));

-- A refused order leaves no customer behind.
select throws_ok(
  $$select public.create_order(
    p_idempotency_key => 'test-key-customer-0004',
    p_customer_name => 'Nobody',
    p_phone_e164 => '+94771110003',
    p_address_line => '1 Road', p_city => 'Colombo', p_district => 'Nowhere',
    p_payment_method => 'cod',
    p_items => jsonb_build_array(jsonb_build_object(
      'variant_id', (select id from public.product_variants where sku = 'AYD-WM-06'), 'quantity', 1)))$$,
  'P0001', 'UNKNOWN_DISTRICT', 'an order to an unknown district is refused'
);
select is(
  (select count(*)::integer from public.customers where phone_e164 = '+94771110003'),
  0, 'the refused order created no customer'
);

-- Deliver one of Nimal's orders and Kamala's.
select public.update_order_status((select id from t_orders where n = 1), 'pending', 'delivered', null);
select public.update_order_status((select id from t_orders where n = 3), 'pending', 'delivered', null);
update public.orders set created_at = now() - interval '60 days'
where id = (select id from t_orders where n = 3);

select results_eq(
  $$select all_orders, delivered_orders, spend_lkr, open_orders
    from public.customer_summaries where phone_e164 = '+94771110001'$$,
  $$values (2, 1, 1340, 1)$$,
  'summaries count delivered orders as purchases and the rest as open'
);

select results_eq(
  $$select phone_e164, orders, spend_lkr from public.top_customers(null, 5)
    where phone_e164 in ('+94771110001', '+94771110002') order by phone_e164$$,
  $$values ('+94771110001'::text, 1, 1340), ('+94771110002'::text, 1, 1340)$$,
  'all time: both delivered customers'
);
select is(
  (select count(*)::integer from public.top_customers(now() - interval '30 days', 50)
   where phone_e164 = '+94771110002'),
  0, 'a period leaves out orders placed before it'
);

-- Tags are checked.
select throws_ok(
  $$update public.customers set tags = '{VIP}' where phone_e164 = '+94771110001'$$,
  '23514', null, 'tags must be lowercase'
);

-- The browser sees none of it.
set local role anon;
select throws_ok('select 1 from public.customers', '42501', null, 'anon cannot read customers');
select throws_ok('select 1 from public.customer_summaries', '42501', null, 'anon cannot read summaries');
select throws_ok('select * from public.top_customers()', '42501', null, 'anon cannot run top_customers');

select * from finish();
rollback;
