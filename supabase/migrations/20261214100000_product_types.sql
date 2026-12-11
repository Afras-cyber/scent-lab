-- Product types and free delivery by type.
--
-- Every product gets a type (decant, full bottle, miniature, pocket). Staff
-- pick at /admin/delivery which types count towards free delivery
-- (`free_delivery_types`, default decants only): create_order compares only
-- those lines with the minimum, so a full bottle never earns free delivery
-- on its own, but rides free in an order whose decants reach it.
-- Products in the `decant` collection (the old badge rule) become decants.

create type public.product_type as enum ('decant', 'full_bottle', 'miniature', 'pocket');

alter table public.products
  add column product_type public.product_type not null default 'full_bottle';

update public.products p set product_type = 'decant'
where exists (
  select 1 from public.product_collections pc
  join public.collections c on c.id = pc.collection_id
  where pc.product_id = p.id and c.slug = 'decant'
);

insert into public.site_settings (key, value, is_public) values
  ('free_delivery_types', '["decant"]', true)
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- create_order
-- ---------------------------------------------------------------------------
-- Same as in 20261212100000_cod_handling.sql, except that free delivery
-- compares only the lines whose product type is in `free_delivery_types`.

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
  v_free_subtotal integer;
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
    -- Only products of the types staff picked count towards the minimum.
    select coalesce(sum(op.price_lkr * l.qty), 0)::integer into v_free_subtotal
    from unnest(v_ids, v_qtys) as l (id, qty)
    join public.product_variants v on v.id = l.id
    join public.products p on p.id = v.product_id
    join public.offer_prices(v_ids) op on op.variant_id = l.id
    where p.product_type::text in (
      select jsonb_array_elements_text(coalesce(
        (select value from public.site_settings where key = 'free_delivery_types'),
        '["decant"]'::jsonb))
    );
    if coalesce(v_free_enabled, true) and v_threshold is not null and v_free_subtotal >= v_threshold then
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
-- save_product
-- ---------------------------------------------------------------------------
-- Same as in 20261204100000_admin_products.sql, plus p_product.product_type
-- (kept when missing).

create or replace function public.save_product(
  p_product_id uuid,
  p_product jsonb,
  p_variants jsonb,
  p_collection_ids uuid[],
  p_notes jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_product_id;
  v_old_slug text;
  v_constraint text;
  v_variant jsonb;
  v_index integer := 0;
  v_variant_id uuid;
  v_keep uuid[] := '{}'::uuid[];
begin
  if p_product is null or jsonb_typeof(p_product) <> 'object'
     or p_variants is null or jsonb_typeof(p_variants) <> 'array'
     or jsonb_array_length(p_variants) not between 1 and 20
     or p_notes is null or jsonb_typeof(p_notes) <> 'array'
     or coalesce(char_length(trim(p_product ->> 'name')), 0) not between 2 and 120
     or coalesce(p_product ->> 'slug', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or char_length(p_product ->> 'slug') > 120
  then
    raise exception 'INVALID_INPUT';
  end if;

  begin
    if v_id is null then
      insert into public.products (slug, name) values (p_product ->> 'slug', trim(p_product ->> 'name'))
      returning id into v_id;
    else
      select slug into v_old_slug from public.products where id = v_id for update;
      if not found then
        raise exception 'PRODUCT_NOT_FOUND';
      end if;
    end if;

    update public.products set
      slug = p_product ->> 'slug',
      name = trim(p_product ->> 'name'),
      short_description = nullif(trim(p_product ->> 'short_description'), ''),
      description = nullif(trim(p_product ->> 'description'), ''),
      gender = nullif(p_product ->> 'gender', ''),
      occasions = coalesce(array(select jsonb_array_elements_text(p_product -> 'occasions')), '{}'),
      concentration = nullif(trim(p_product ->> 'concentration'), ''),
      longevity = nullif(trim(p_product ->> 'longevity'), ''),
      projection = (p_product ->> 'projection')::smallint,
      sweetness = (p_product ->> 'sweetness')::smallint,
      freshness = (p_product ->> 'freshness')::smallint,
      seasons = coalesce(array(select jsonb_array_elements_text(p_product -> 'seasons')), '{}'),
      scent_story = nullif(trim(p_product ->> 'scent_story'), ''),
      is_active = coalesce((p_product ->> 'is_active')::boolean, true),
      is_featured = coalesce((p_product ->> 'is_featured')::boolean, false),
      product_type = coalesce((p_product ->> 'product_type')::public.product_type, product_type)
    where id = v_id;

    -- Variants: the ones kept must belong to this product.
    select coalesce(array_agg((v ->> 'id')::uuid), '{}') into v_keep
    from jsonb_array_elements(p_variants) v
    where v ? 'id' and v ->> 'id' is not null;

    if exists (
      select 1 from unnest(v_keep) k
      where not exists (select 1 from public.product_variants pv where pv.id = k and pv.product_id = v_id)
    ) then
      raise exception 'INVALID_INPUT';
    end if;

    -- Lock in id order, like create_order, then drop the removed ones.
    perform 1 from public.product_variants where product_id = v_id order by id for update;
    delete from public.product_variants where product_id = v_id and id <> all (v_keep);

    for v_variant in select * from jsonb_array_elements(p_variants)
    loop
      if coalesce(char_length(trim(v_variant ->> 'label')), 0) not between 1 and 60
         or (v_variant ->> 'sku') is not null and char_length(v_variant ->> 'sku') > 40
      then
        raise exception 'INVALID_INPUT';
      end if;

      v_variant_id := (v_variant ->> 'id')::uuid;
      if v_variant_id is null then
        insert into public.product_variants (product_id, label, sku, price_lkr, compare_at_lkr, stock, sort_order, is_active)
        values (
          v_id, trim(v_variant ->> 'label'), nullif(upper(trim(v_variant ->> 'sku')), ''),
          (v_variant ->> 'price_lkr')::integer, (v_variant ->> 'compare_at_lkr')::integer,
          (v_variant ->> 'stock')::integer, v_index,
          coalesce((v_variant ->> 'is_active')::boolean, true)
        );
      else
        update public.product_variants set
          label = trim(v_variant ->> 'label'),
          sku = nullif(upper(trim(v_variant ->> 'sku')), ''),
          price_lkr = (v_variant ->> 'price_lkr')::integer,
          compare_at_lkr = (v_variant ->> 'compare_at_lkr')::integer,
          stock = stock + (v_variant ->> 'stock')::integer
                  - coalesce((v_variant ->> 'stock_seen')::integer, stock),
          sort_order = v_index,
          is_active = coalesce((v_variant ->> 'is_active')::boolean, true)
        where id = v_variant_id;
      end if;
      v_index := v_index + 1;
    end loop;

    -- Collections and notes are replaced as a whole.
    delete from public.product_collections
    where product_id = v_id and collection_id <> all (coalesce(p_collection_ids, '{}'));
    insert into public.product_collections (product_id, collection_id)
    select v_id, c from unnest(coalesce(p_collection_ids, '{}')) c
    on conflict do nothing;

    delete from public.product_notes where product_id = v_id;
    insert into public.product_notes (product_id, note_id, tier, sort_order)
    select v_id, (n.value ->> 'note_id')::uuid, nullif(n.value ->> 'tier', ''), (n.ordinality - 1)::integer
    from jsonb_array_elements(p_notes) with ordinality n;
  exception
    when unique_violation then
      get stacked diagnostics v_constraint = constraint_name;
      if v_constraint = 'products_slug_key' then
        raise exception 'SLUG_TAKEN';
      elsif v_constraint = 'product_variants_sku_key' then
        raise exception 'SKU_TAKEN';
      end if;
      raise exception 'INVALID_INPUT';
    when check_violation then
      get stacked diagnostics v_constraint = constraint_name;
      if v_constraint = 'product_variants_stock_check' then
        raise exception 'STOCK_CONFLICT';
      end if;
      raise exception 'INVALID_INPUT';
    when not_null_violation or foreign_key_violation or invalid_text_representation
         or numeric_value_out_of_range or invalid_parameter_value then
      raise exception 'INVALID_INPUT';
  end;

  return jsonb_build_object('product_id', v_id, 'slug', p_product ->> 'slug', 'old_slug', v_old_slug);
end;
$$;

-- ---------------------------------------------------------------------------
-- save_delivery_settings
-- ---------------------------------------------------------------------------
-- Same as in 20261212100000_cod_handling.sql, plus p_free_types (product
-- types that count towards free delivery; empty = none).

drop function public.save_delivery_settings(boolean, integer, jsonb, jsonb, jsonb, uuid);

create function public.save_delivery_settings(
  p_free_enabled boolean,
  p_free_threshold_lkr integer,
  p_free_types text[],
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
     or p_free_types is null or cardinality(p_free_types) > 10
     or exists (select 1 from unnest(p_free_types) t
                where t is null or t not in (select unnest(enum_range(null::public.product_type))::text))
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
    ('free_delivery_types', to_jsonb(array(select distinct unnest(p_free_types) order by 1)), true, p_admin_id),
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

revoke all on function public.save_delivery_settings(boolean, integer, text[], jsonb, jsonb, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.save_delivery_settings(boolean, integer, text[], jsonb, jsonb, jsonb, uuid) to service_role;
