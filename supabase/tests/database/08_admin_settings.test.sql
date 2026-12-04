-- save_delivery_settings, as the server.
begin;
select plan(8);

set local role service_role;

create temporary table t_zones as
select id, district from public.delivery_zones;

select public.save_delivery_settings(
  7500,
  (select jsonb_agg(jsonb_build_object(
     'id', id,
     'fee_lkr', case when district = 'Colombo' then 300 else 450 end,
     'estimated_days', case when district = 'Colombo' then ' Next day ' else '2–4 days' end,
     'is_active', district <> 'Jaffna'))
   from t_zones),
  null
);

select is((select (value #>> '{}')::integer from public.site_settings where key = 'free_delivery_threshold_lkr'), 7500, 'saves the threshold');
select is((select fee_lkr from public.delivery_zones where district = 'Colombo'), 300, 'saves the fee');
select is((select estimated_days from public.delivery_zones where district = 'Colombo'), 'Next day', 'trims the delivery time');
select is((select is_active from public.delivery_zones where district = 'Jaffna'), false, 'turns a district off');

select throws_ok(
  $$ select public.save_delivery_settings(5000,
       (select jsonb_agg(jsonb_build_object('id', id, 'fee_lkr', 400, 'estimated_days', '2 days', 'is_active', false)) from t_zones),
       null) $$,
  'NO_ACTIVE_ZONE', 'keeps at least one district on'
);
select is((select fee_lkr from public.delivery_zones where district = 'Colombo'), 300, 'a refused save changes nothing');

select throws_ok(
  $$ select public.save_delivery_settings(5000,
       jsonb_build_array(jsonb_build_object('id', (select id from t_zones limit 1), 'fee_lkr', -1, 'estimated_days', '2 days', 'is_active', true)),
       null) $$,
  'INVALID_INPUT', 'rejects negative fees'
);

reset role;
set local role anon;
select throws_ok(
  $$ select public.save_delivery_settings(0, '[]', null) $$,
  '42501', null, 'anon cannot call it'
);

select * from finish();
rollback;
