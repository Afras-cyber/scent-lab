-- save_delivery_settings, as the server.
begin;
select plan(18);

set local role service_role;

create temporary table t_zones as
select id, district from public.delivery_zones;

select public.save_delivery_settings(
  false,
  7500,
  array['miniature', 'decant', 'decant'],
  '{"enabled": true, "hours": " 11 AM – 6:30 PM ", "pickupArea": "Mawanella"}',
  '{"enabled": true, "fee": 150}',
  (select jsonb_agg(jsonb_build_object(
     'id', id,
     'fee_lkr', case when district = 'Colombo' then 300 else 450 end,
     'estimated_days', case when district = 'Colombo' then ' Next day ' else '2–4 days' end,
     'is_active', district <> 'Jaffna',
     'flash_available', district = 'Kegalle'))
   from t_zones),
  null
);

select is((select (value #>> '{}')::integer from public.site_settings where key = 'free_delivery_threshold_lkr'), 7500, 'saves the threshold');
select is((select fee_lkr from public.delivery_zones where district = 'Colombo'), 300, 'saves the fee');
select is((select estimated_days from public.delivery_zones where district = 'Colombo'), 'Next day', 'trims the delivery time');
select is((select is_active from public.delivery_zones where district = 'Jaffna'), false, 'turns a district off');
select is((select (value #>> '{}')::boolean from public.site_settings where key = 'free_delivery_enabled'), false, 'saves the free-delivery switch');
select is((select value ->> 'hours' from public.site_settings where key = 'flash_delivery'), '11 AM – 6:30 PM', 'saves the trimmed Flash hours');
select is((select flash_available from public.delivery_zones where district = 'Kegalle'), true, 'turns Flash on for a district');
select is((select flash_available from public.delivery_zones where district = 'Colombo'), false, 'leaves Flash off elsewhere');
select is((select value from public.site_settings where key = 'cod_handling'), '{"enabled": true, "fee": 150}'::jsonb, 'saves the handling charges');
select is((select value from public.site_settings where key = 'free_delivery_types'), '["decant", "miniature"]'::jsonb, 'saves the counted types once each');

select throws_ok(
  $$ select public.save_delivery_settings(true, 5000, array['magnum'], '{"enabled": false, "hours": "", "pickupArea": ""}', '{"enabled": false, "fee": 0}',
       (select jsonb_agg(jsonb_build_object('id', id, 'fee_lkr', 400, 'estimated_days', '2 days', 'is_active', true, 'flash_available', false)) from t_zones),
       null) $$,
  'INVALID_INPUT', 'rejects unknown product types'
);

select throws_ok(
  $$ select public.save_delivery_settings(true, 5000, array['decant'], '{"enabled": false, "hours": "", "pickupArea": ""}', '{"enabled": true, "fee": 12.5}',
       (select jsonb_agg(jsonb_build_object('id', id, 'fee_lkr', 400, 'estimated_days', '2 days', 'is_active', true, 'flash_available', false)) from t_zones),
       null) $$,
  'INVALID_INPUT', 'rejects fractional handling charges'
);
select throws_ok(
  $$ select public.save_delivery_settings(true, 5000, array['decant'], '{"enabled": false, "hours": "", "pickupArea": ""}', '{"fee": 100}',
       (select jsonb_agg(jsonb_build_object('id', id, 'fee_lkr', 400, 'estimated_days', '2 days', 'is_active', true, 'flash_available', false)) from t_zones),
       null) $$,
  'INVALID_INPUT', 'handling charges need the on/off switch'
);

select throws_ok(
  $$ select public.save_delivery_settings(true, 5000, array['decant'], '{"enabled": true, "hours": "", "pickupArea": ""}', '{"enabled": false, "fee": 0}',
       (select jsonb_agg(jsonb_build_object('id', id, 'fee_lkr', 400, 'estimated_days', '2 days', 'is_active', true, 'flash_available', false)) from t_zones),
       null) $$,
  'INVALID_INPUT', 'Flash on needs hours and a pickup area'
);

select throws_ok(
  $$ select public.save_delivery_settings(true, 5000, array['decant'], '{"enabled": false, "hours": "", "pickupArea": ""}', '{"enabled": false, "fee": 0}',
       (select jsonb_agg(jsonb_build_object('id', id, 'fee_lkr', 400, 'estimated_days', '2 days', 'is_active', false, 'flash_available', false)) from t_zones),
       null) $$,
  'NO_ACTIVE_ZONE', 'keeps at least one district on'
);
select is((select fee_lkr from public.delivery_zones where district = 'Colombo'), 300, 'a refused save changes nothing');

select throws_ok(
  $$ select public.save_delivery_settings(true, 5000, array['decant'], '{"enabled": false, "hours": "", "pickupArea": ""}', '{"enabled": false, "fee": 0}',
       jsonb_build_array(jsonb_build_object('id', (select id from t_zones limit 1), 'fee_lkr', -1, 'estimated_days', '2 days', 'is_active', true, 'flash_available', false)),
       null) $$,
  'INVALID_INPUT', 'rejects negative fees'
);

reset role;
set local role anon;
select throws_ok(
  $$ select public.save_delivery_settings(true, 0, '{}', '{}', '{}', '[]', null) $$,
  '42501', null, 'anon cannot call it'
);

select * from finish();
rollback;
