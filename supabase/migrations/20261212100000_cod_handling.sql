-- Handling charges on Cash on Delivery orders.
--
-- Staff set one amount at /admin/delivery (`cod_handling` setting:
-- {"enabled", "fee"}). create_order adds it to every COD order while it is
-- on, free delivery or not: free delivery waives only the courier fee.
-- Orders keep it as a snapshot in `handling_fee_lkr` (0 for older orders and
-- bank transfers); `total_lkr` includes it, so payments and balances need no
-- change.

alter table public.orders
  add column handling_fee_lkr integer not null default 0 check (handling_fee_lkr >= 0);

-- The total now includes it (was: subtotal + delivery).
alter table public.orders drop constraint orders_check;
alter table public.orders
  add constraint orders_total_check
  check (total_lkr = subtotal_lkr + delivery_fee_lkr + handling_fee_lkr);

insert into public.site_settings (key, value, is_public) values
  ('cod_handling', '{"enabled": false, "fee": 0}', true)
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- create_order
-- ---------------------------------------------------------------------------
-- Same as in 20261210100000_offers.sql, plus the handling charge (step 5b).

create or replace function public.create_order(
  p_idempotency_key text,
  p_customer_name text,
  p_phone_e164 text,
  p_address_line text,
  p_city text,
  p_district text,
  p_payment_method public.payment_method,
  p_items jsonb,
  p_email text default null,
  p_notes text default null,
  p_delivery_method public.delivery_method default 'courier',
  p_whatsapp_e164 text default null,
  p_slip_path text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_lines constant integer := 30; -- commerceConfig.maxLinesPerOrder
  max_qty constant integer := 20;   -- commerceConfig.maxQtyPerLine
  existing public.orders;
  new_order public.orders;
  v_ids uuid[];
  v_qtys integer[];
  bad_variant uuid;
  v_subtotal integer;
  v_discount integer;
  v_zone public.delivery_zones;
  v_fee integer;
  v_threshold integer;
  v_free_enabled boolean;
  v_flash jsonb;
  v_cod jsonb;
  v_handling integer := 0;
begin
  -- 0. Input shape
  if p_idempotency_key is null or char_length(p_idempotency_key) not between 16 and 100
     or coalesce(char_length(trim(p_customer_name)), 0) not between 2 and 100
     or p_phone_e164 is null or p_phone_e164 !~ '^\+94\d{9}$'
     or (p_whatsapp_e164 is not null and p_whatsapp_e164 !~ '^\+94\d{9}$')
     or (p_email is not null and char_length(p_email) > 254)
     or coalesce(char_length(trim(p_address_line)), 0) not between 5 and 300
     or coalesce(char_length(trim(p_city)), 0) not between 2 and 100
     or (p_notes is not null and char_length(p_notes) > 500)
     or p_payment_method is null
     or p_delivery_method is null
     or p_items is null or jsonb_typeof(p_items) <> 'array'
     or (p_slip_path is not null and (char_length(p_slip_path) > 200
         or p_slip_path !~ '^slips/[0-9a-f-]{36}/slip\.(webp|pdf)$'))
     or (p_payment_method = 'bank_transfer' and p_slip_path is null)
  then
    raise exception 'INVALID_INPUT';
  end if;

  -- 1. Idempotency: the same key always returns the same order. The advisory
  -- lock serialises concurrent retries of one key.
  perform pg_advisory_xact_lock(hashtextextended(p_idempotency_key, 0));

  select * into existing from public.orders where idempotency_key = p_idempotency_key;
  if found then
    return jsonb_build_object(
      'order_id', existing.id,
      'code', existing.code,
      'subtotal_lkr', existing.subtotal_lkr,
      'discount_lkr', existing.discount_lkr,
      'delivery_fee_lkr', existing.delivery_fee_lkr,
      'handling_fee_lkr', existing.handling_fee_lkr,
      'total_lkr', existing.total_lkr,
      'created', false
    );
  end if;

  -- Parse lines into parallel arrays (sorted by id), merging duplicates.
  begin
    select coalesce(array_agg(variant_id order by variant_id), '{}'),
           coalesce(array_agg(quantity order by variant_id), '{}')
    into v_ids, v_qtys
    from (
      select (item ->> 'variant_id')::uuid as variant_id,
             sum((item ->> 'quantity')::integer)::integer as quantity
      from jsonb_array_elements(p_items) as item
      group by 1
    ) merged;
  exception
    when invalid_text_representation or numeric_value_out_of_range or invalid_parameter_value then
      raise exception 'INVALID_INPUT';
  end;

  if cardinality(v_ids) = 0 or cardinality(v_ids) > max_lines
     or exists (select 1 from unnest(v_ids, v_qtys) as l (id, qty)
                where l.id is null or l.qty is null or l.qty not between 1 and max_qty)
  then
    raise exception 'INVALID_INPUT';
  end if;

  -- 2 + 3. Lock the variant rows (in id order, to avoid deadlocks), then check them.
  perform 1 from public.product_variants where id = any (v_ids) order by id for update;

  select l.id into bad_variant
  from unnest(v_ids) as l (id)
  left join public.product_variants v on v.id = l.id
  left join public.products p on p.id = v.product_id
  where v.id is null or not v.is_active or not p.is_active
  limit 1;
  if found then
    raise exception 'VARIANT_UNAVAILABLE' using detail = bad_variant::text;
  end if;

  select l.id into bad_variant
  from unnest(v_ids, v_qtys) as l (id, qty)
  join public.product_variants v on v.id = l.id
  where v.stock < l.qty
  limit 1;
  if found then
    raise exception 'INSUFFICIENT_STOCK' using detail = bad_variant::text;
  end if;

  -- 4. Subtotal from database prices and live offers only.
  select sum(op.price_lkr * l.qty)::integer,
         sum((op.list_price_lkr - op.price_lkr) * l.qty)::integer
  into v_subtotal, v_discount
  from unnest(v_ids, v_qtys) as l (id, qty)
  join public.offer_prices(v_ids) op on op.variant_id = l.id;

  -- 5. Delivery: the district must be on; then the method decides the fee.
  select * into v_zone from public.delivery_zones where district = p_district and is_active;
  if not found then
    raise exception 'UNKNOWN_DISTRICT';
  end if;

  if p_delivery_method = 'pickup' then
    raise exception 'DELIVERY_METHOD_UNAVAILABLE';
  elsif p_delivery_method = 'flash' then
    select value into v_flash from public.site_settings where key = 'flash_delivery';
    if not coalesce((v_flash ->> 'enabled')::boolean, false) or not v_zone.flash_available then
      raise exception 'DELIVERY_METHOD_UNAVAILABLE';
    end if;
    v_fee := 0;
  else
    v_fee := v_zone.fee_lkr;
    select coalesce((value #>> '{}')::boolean, true) into v_free_enabled
    from public.site_settings where key = 'free_delivery_enabled';
    select (value #>> '{}')::integer into v_threshold
    from public.site_settings where key = 'free_delivery_threshold_lkr';
    if coalesce(v_free_enabled, true) and v_threshold is not null and v_subtotal >= v_threshold then
      v_fee := 0;
    end if;
  end if;

  -- 5b. Handling charges on Cash on Delivery, while staff have them on.
  if p_payment_method = 'cod' then
    select value into v_cod from public.site_settings where key = 'cod_handling';
    if coalesce((v_cod ->> 'enabled')::boolean, false) then
      v_handling := greatest(coalesce((v_cod ->> 'fee')::integer, 0), 0);
    end if;
  end if;

  -- 6. Order, item snapshots and first timeline event.
  insert into public.orders (
    customer_name, phone_e164, whatsapp_e164, email, address_line, city, district, notes,
    payment_method, payment_status, delivery_method, payment_slip_path,
    subtotal_lkr, discount_lkr, delivery_fee_lkr, handling_fee_lkr, total_lkr, idempotency_key
  ) values (
    trim(p_customer_name), p_phone_e164, nullif(p_whatsapp_e164, p_phone_e164),
    nullif(lower(trim(p_email)), ''), trim(p_address_line), trim(p_city),
    p_district, nullif(trim(p_notes), ''),
    p_payment_method,
    case when p_payment_method = 'bank_transfer' then 'awaiting_verification' else 'unpaid' end::public.payment_status,
    p_delivery_method, p_slip_path,
    v_subtotal, v_discount, v_fee, v_handling, v_subtotal + v_fee + v_handling, p_idempotency_key
  )
  returning * into new_order;

  insert into public.order_items (
    order_id, variant_id, product_name, product_slug, variant_label, sku,
    unit_price_lkr, list_price_lkr, offer_id, offer_title, quantity
  )
  select new_order.id, v.id, p.name, p.slug, v.label, v.sku,
         op.price_lkr, op.list_price_lkr, op.offer_id, op.offer_title, l.qty
  from unnest(v_ids, v_qtys) as l (id, qty)
  join public.product_variants v on v.id = l.id
  join public.products p on p.id = v.product_id
  join public.offer_prices(v_ids) op on op.variant_id = l.id
  order by p.name, v.label;

  insert into public.order_events (order_id, status, note)
  values (new_order.id, 'pending', 'Order placed');

  -- 7. Reduce stock (rows are already locked).
  update public.product_variants v
  set stock = v.stock - l.qty
  from unnest(v_ids, v_qtys) as l (id, qty)
  where v.id = l.id;

  -- 8. Result
  return jsonb_build_object(
    'order_id', new_order.id,
    'code', new_order.code,
    'subtotal_lkr', new_order.subtotal_lkr,
    'discount_lkr', new_order.discount_lkr,
    'delivery_fee_lkr', new_order.delivery_fee_lkr,
    'handling_fee_lkr', new_order.handling_fee_lkr,
    'total_lkr', new_order.total_lkr,
    'created', true
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- save_delivery_settings
-- ---------------------------------------------------------------------------
-- Same as in 20261208100000_checkout_delivery.sql, plus p_cod_handling
-- ({"enabled", "fee"}).

drop function public.save_delivery_settings(boolean, integer, jsonb, jsonb, uuid);

create function public.save_delivery_settings(
  p_free_enabled boolean,
  p_free_threshold_lkr integer,
  p_flash jsonb,
  p_cod_handling jsonb,
  p_zones jsonb,
  p_admin_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zone jsonb;
begin
  if p_free_enabled is null
     or p_free_threshold_lkr is null or p_free_threshold_lkr not between 0 and 10000000
     or p_flash is null or jsonb_typeof(p_flash) <> 'object'
     or jsonb_typeof(p_flash -> 'enabled') is distinct from 'boolean'
     or jsonb_typeof(p_flash -> 'hours') is distinct from 'string'
     or jsonb_typeof(p_flash -> 'pickupArea') is distinct from 'string'
     or char_length(p_flash ->> 'hours') > 60
     or char_length(p_flash ->> 'pickupArea') > 80
     or ((p_flash ->> 'enabled')::boolean
         and (char_length(trim(p_flash ->> 'hours')) = 0 or char_length(trim(p_flash ->> 'pickupArea')) = 0))
     or p_cod_handling is null or jsonb_typeof(p_cod_handling) <> 'object'
     or jsonb_typeof(p_cod_handling -> 'enabled') is distinct from 'boolean'
     or jsonb_typeof(p_cod_handling -> 'fee') is distinct from 'number'
     or (p_cod_handling ->> 'fee')::numeric not between 0 and 100000
     or (p_cod_handling ->> 'fee')::numeric <> trunc((p_cod_handling ->> 'fee')::numeric)
     or p_zones is null or jsonb_typeof(p_zones) <> 'array'
     or jsonb_array_length(p_zones) not between 1 and 100
  then
    raise exception 'INVALID_INPUT';
  end if;

  for v_zone in select value from jsonb_array_elements(p_zones) loop
    if jsonb_typeof(v_zone -> 'fee_lkr') is distinct from 'number'
       or (v_zone ->> 'fee_lkr')::numeric not between 0 and 100000
       or (v_zone ->> 'fee_lkr')::numeric <> trunc((v_zone ->> 'fee_lkr')::numeric)
       or coalesce(char_length(trim(v_zone ->> 'estimated_days')), 0) not between 1 and 40
       or jsonb_typeof(v_zone -> 'is_active') is distinct from 'boolean'
       or jsonb_typeof(v_zone -> 'flash_available') is distinct from 'boolean'
       or coalesce(v_zone ->> 'id', '') !~ '^[0-9a-f-]{36}$'
    then
      raise exception 'INVALID_INPUT';
    end if;

    update public.delivery_zones
    set fee_lkr = (v_zone ->> 'fee_lkr')::integer,
        estimated_days = trim(v_zone ->> 'estimated_days'),
        is_active = (v_zone ->> 'is_active')::boolean,
        flash_available = (v_zone ->> 'flash_available')::boolean
    where id = (v_zone ->> 'id')::uuid;
    if not found then
      raise exception 'ZONE_NOT_FOUND';
    end if;
  end loop;

  if not exists (select 1 from public.delivery_zones where is_active) then
    raise exception 'NO_ACTIVE_ZONE';
  end if;

  insert into public.site_settings (key, value, is_public, updated_by) values
    ('free_delivery_threshold_lkr', to_jsonb(p_free_threshold_lkr), true, p_admin_id),
    ('free_delivery_enabled', to_jsonb(p_free_enabled), true, p_admin_id),
    ('flash_delivery', jsonb_build_object(
       'enabled', (p_flash ->> 'enabled')::boolean,
       'hours', trim(p_flash ->> 'hours'),
       'pickupArea', trim(p_flash ->> 'pickupArea')), true, p_admin_id),
    ('cod_handling', jsonb_build_object(
       'enabled', (p_cod_handling ->> 'enabled')::boolean,
       'fee', (p_cod_handling ->> 'fee')::integer), true, p_admin_id)
  on conflict (key) do update
    set value = excluded.value, is_public = true, updated_by = excluded.updated_by;
end;
$$;

revoke all on function public.save_delivery_settings(boolean, integer, jsonb, jsonb, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.save_delivery_settings(boolean, integer, jsonb, jsonb, jsonb, uuid) to service_role;
