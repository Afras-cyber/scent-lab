-- Free delivery by product type: only the ticked types count towards the
-- minimum, but the whole order ships free once they reach it.
begin;
select plan(6);

-- Offers would change the prices; 10_offers covers them.
delete from public.offers;
update public.site_settings set value = 'true' where key = 'free_delivery_enabled';
update public.site_settings set value = '5000' where key = 'free_delivery_threshold_lkr';
update public.site_settings set value = '["decant"]' where key = 'free_delivery_types';

-- Oud Royale 12ml (2,490) plays a decant, White Musk 6ml (990) a full bottle.
update public.products set product_type = 'decant' where slug = 'oud-royale';
update public.products set product_type = 'full_bottle' where slug = 'white-musk-attar';
update public.product_variants set stock = 100 where sku in ('AYD-OR-12', 'AYD-WM-06');

set local role service_role;

create temporary table t_variants as
select v.id, p.slug
from public.product_variants v
join public.products p on p.id = v.product_id
where v.sku in ('AYD-OR-12', 'AYD-WM-06');

create function pg_temp.fee(p_key text, p_items jsonb) returns integer
language sql as $$
  select (public.create_order(
    p_idempotency_key => p_key,
    p_customer_name => 'Type Test',
    p_phone_e164 => '+94771230000',
    p_address_line => '12 Temple Road',
    p_city => 'Kandy',
    p_district => 'Kandy',
    p_payment_method => 'cod',
    p_items => p_items
  ) ->> 'delivery_fee_lkr')::integer
$$;

create function pg_temp.line(p_slug text, p_qty integer) returns jsonb
language sql as $$
  select jsonb_build_object('variant_id', (select id from t_variants where slug = p_slug), 'quantity', p_qty)
$$;

select is(
  pg_temp.fee('type-test-key-00001', jsonb_build_array(pg_temp.line('oud-royale', 3))),
  0, 'decants at the minimum ship free'
);
select is(
  pg_temp.fee('type-test-key-00002', jsonb_build_array(pg_temp.line('white-musk-attar', 10))),
  450, 'full bottles over the minimum pay the fee'
);
select is(
  pg_temp.fee('type-test-key-00003', jsonb_build_array(pg_temp.line('oud-royale', 3), pg_temp.line('white-musk-attar', 1))),
  0, 'a full bottle rides free with enough decants'
);
select is(
  pg_temp.fee('type-test-key-00004', jsonb_build_array(pg_temp.line('oud-royale', 1), pg_temp.line('white-musk-attar', 5))),
  450, 'full bottles do not help decants reach the minimum'
);

reset role;
update public.site_settings set value = '["decant", "full_bottle"]' where key = 'free_delivery_types';
set local role service_role;
select is(
  pg_temp.fee('type-test-key-00005', jsonb_build_array(pg_temp.line('oud-royale', 1), pg_temp.line('white-musk-attar', 5))),
  0, 'ticked types count together'
);

reset role;
update public.site_settings set value = '[]' where key = 'free_delivery_types';
set local role service_role;
select is(
  pg_temp.fee('type-test-key-00006', jsonb_build_array(pg_temp.line('oud-royale', 5))),
  450, 'no ticked type means no free delivery'
);

select * from finish();
rollback;
