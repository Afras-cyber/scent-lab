-- Offers: time-limited discounts on all products, some collections or
-- hand-picked products, with an offer bar and countdown on the storefront.
--
-- Pricing rule (mirrored in src/features/offers/pricing.ts; keep both in step):
--   percent  round(price * (100 - value) / 100), value 1..90
--   fixed    price - value, and only for variants priced above the value
-- An offer is live while is_active and starts_at (or null) <= now() < ends_at.
-- A variant gets the lowest price among the live offers that cover it; ties
-- go to the higher priority (sort_order, then the older offer). Offers never
-- stack. They apply to price_lkr; compare_at_lkr stays a display price.
--
-- The tables have RLS on and no anon grants. The storefront reads offers only
-- through live_offers() and offer_prices() (security definer), so the cart,
-- checkout and catalog agree, offers on hidden collections still work, and
-- scheduled offers stay private until they start.
-- New error codes: DISCOUNT_TOO_LARGE, EMPTY_SCOPE.

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title text not null check (char_length(title) between 2 and 80),
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value integer not null check (
    discount_value > 0 and (discount_type <> 'percent' or discount_value <= 90)
  ),
  scope text not null check (scope in ('all', 'collections', 'products')),
  starts_at timestamptz,
  ends_at timestamptz not null,
  is_active boolean not null default true,
  show_in_bar boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.admin_users (id) on delete set null,
  check (starts_at is null or ends_at > starts_at)
);

create trigger offers_updated_at before update on public.offers
  for each row execute function public.set_updated_at();

create table public.offer_collections (
  offer_id uuid not null references public.offers (id) on delete cascade,
  collection_id uuid not null references public.collections (id) on delete cascade,
  primary key (offer_id, collection_id)
);
create index offer_collections_collection_idx on public.offer_collections (collection_id);

create table public.offer_products (
  offer_id uuid not null references public.offers (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  primary key (offer_id, product_id)
);
create index offer_products_product_idx on public.offer_products (product_id);

alter table public.offers enable row level security;
alter table public.offer_collections enable row level security;
alter table public.offer_products enable row level security;

-- Snapshots: what the customer paid before the offer, and which offer.
alter table public.order_items
  add column list_price_lkr integer check (list_price_lkr >= 0),
  add column offer_id uuid references public.offers (id) on delete set null,
  add column offer_title text;

-- Savings, for display. total_lkr stays subtotal + delivery: the subtotal is
-- already the discounted sum.
alter table public.orders
  add column discount_lkr integer not null default 0 check (discount_lkr >= 0);

-- ---------------------------------------------------------------------------
-- Helpers (internal)
-- ---------------------------------------------------------------------------

create function public.offer_is_live(p_offer public.offers, p_at timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_offer.is_active
    and (p_offer.starts_at is null or p_offer.starts_at <= p_at)
    and p_offer.ends_at > p_at;
$$;

create function public.offer_covers(p_offer public.offers, p_product_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_offer.scope = 'all'
    or (p_offer.scope = 'products' and exists (
      select 1 from public.offer_products op
      where op.offer_id = p_offer.id and op.product_id = p_product_id))
    or (p_offer.scope = 'collections' and exists (
      select 1 from public.offer_collections oc
      join public.product_collections pc on pc.collection_id = oc.collection_id
      where oc.offer_id = p_offer.id and pc.product_id = p_product_id));
$$;

-- The offer's price for a variant, or null when it doesn't lower it.
create function public.offer_apply(p_offer public.offers, p_price integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_offer.discount_type = 'percent'
      then nullif(least(round(p_price * (100 - p_offer.discount_value) / 100.0)::integer, p_price), p_price)
    when p_price > p_offer.discount_value
      then p_price - p_offer.discount_value
  end;
$$;

revoke all on function public.offer_is_live(public.offers, timestamptz) from public, anon, authenticated;
revoke all on function public.offer_covers(public.offers, uuid) from public, anon, authenticated;
revoke all on function public.offer_apply(public.offers, integer) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- offer_prices: the price of each active variant right now
-- ---------------------------------------------------------------------------
-- Used by the cart and by create_order. offer_id/offer_title are null when no
-- offer lowers the price.

create function public.offer_prices(p_variant_ids uuid[])
returns table (variant_id uuid, price_lkr integer, list_price_lkr integer, offer_id uuid, offer_title text)
language sql
stable
security definer
set search_path = ''
as $$
  select v.id, coalesce(best.price, v.price_lkr), v.price_lkr, best.id, best.title
  from public.product_variants v
  join public.products p on p.id = v.product_id
  left join lateral (
    select o.id, o.title, public.offer_apply(o, v.price_lkr) as price
    from public.offers o
    where public.offer_is_live(o, now())
      and public.offer_covers(o, v.product_id)
      and public.offer_apply(o, v.price_lkr) is not null
    order by 3, o.sort_order, o.created_at
    limit 1
  ) best on true
  where v.id = any (p_variant_ids) and v.is_active and p.is_active;
$$;

revoke all on function public.offer_prices(uuid[]) from public;
grant execute on function public.offer_prices(uuid[]) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- live_offers: what the storefront needs to price the catalog and show the bar
-- ---------------------------------------------------------------------------
-- {"offers": [{id, slug, title, discount_type, discount_value, scope,
--   starts_at, ends_at, show_in_bar, updated_at, product_ids, collection_slugs}],
--  "next_change_at"}
-- Live offers in priority order. product_ids lists the active products a
-- collections/products offer covers (null for "all"); collection_slugs the
-- active collections it names (for the bar's link). next_change_at is the
-- next time the set of live offers changes (a start or an end), so the
-- storefront knows how long it may cache the answer.

create function public.live_offers()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'offers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', o.id,
        'slug', o.slug,
        'title', o.title,
        'discount_type', o.discount_type,
        'discount_value', o.discount_value,
        'scope', o.scope,
        'starts_at', o.starts_at,
        'ends_at', o.ends_at,
        'show_in_bar', o.show_in_bar,
        'updated_at', o.updated_at,
        'product_ids', case when o.scope <> 'all' then coalesce((
          select jsonb_agg(p.id order by p.id) from public.products p
          where p.is_active and public.offer_covers(o, p.id)), '[]'::jsonb) end,
        'collection_slugs', coalesce((
          select jsonb_agg(c.slug order by c.sort_order) from public.offer_collections oc
          join public.collections c on c.id = oc.collection_id
          where oc.offer_id = o.id and c.is_active), '[]'::jsonb)
      ) order by o.sort_order, o.created_at)
      from public.offers o
      where public.offer_is_live(o, now())
    ), '[]'::jsonb),
    'next_change_at', (
      select min(t) from (
        select o.ends_at as t from public.offers o where public.offer_is_live(o, now())
        union all
        select o.starts_at from public.offers o
        where o.is_active and o.starts_at > now() and o.ends_at > o.starts_at
      ) changes
    )
  );
$$;

revoke all on function public.live_offers() from public;
grant execute on function public.live_offers() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- create_order: prices through offer_prices
-- ---------------------------------------------------------------------------
-- Same as 20261208100000_checkout_delivery, plus: unit prices and the
-- subtotal come from offer_prices (now() is fixed for the transaction, so
-- every line sees the same offers); items snapshot the list price and the
-- offer; the order records the savings in discount_lkr. Free delivery is
-- judged on the discounted subtotal.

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

  -- 6. Order, item snapshots and first timeline event.
  insert into public.orders (
    customer_name, phone_e164, whatsapp_e164, email, address_line, city, district, notes,
    payment_method, payment_status, delivery_method, payment_slip_path,
    subtotal_lkr, discount_lkr, delivery_fee_lkr, total_lkr, idempotency_key
  ) values (
    trim(p_customer_name), p_phone_e164, nullif(p_whatsapp_e164, p_phone_e164),
    nullif(lower(trim(p_email)), ''), trim(p_address_line), trim(p_city),
    p_district, nullif(trim(p_notes), ''),
    p_payment_method,
    case when p_payment_method = 'bank_transfer' then 'awaiting_verification' else 'unpaid' end::public.payment_status,
    p_delivery_method, p_slip_path,
    v_subtotal, v_discount, v_fee, v_subtotal + v_fee, p_idempotency_key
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
    'total_lkr', new_order.total_lkr,
    'created', true
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- save_offer
-- ---------------------------------------------------------------------------
-- Creates (p_offer_id null) or updates an offer with its collections and
-- products in one transaction. The lists are replaced as a whole and only
-- the one matching the scope is kept.
--
-- p_offer: {"slug", "title", "discount_type", "discount_value", "scope",
--           "starts_at" (null = now), "ends_at", "is_active", "show_in_bar"}
-- A fixed discount must be below the price of every active variant it
-- covers (DISCOUNT_TOO_LARGE); a collections/products offer needs at least
-- one (EMPTY_SCOPE). New offers go last in priority.
-- Returns {"offer_id", "slug"}.

create function public.save_offer(
  p_offer_id uuid,
  p_offer jsonb,
  p_collection_ids uuid[],
  p_product_ids uuid[],
  p_admin_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_offer_id;
  v_scope text := p_offer ->> 'scope';
  v_collections uuid[] := case when v_scope = 'collections' then coalesce(p_collection_ids, '{}') else '{}' end;
  v_products uuid[] := case when v_scope = 'products' then coalesce(p_product_ids, '{}') else '{}' end;
  v_offer public.offers;
  v_min_price integer;
  v_constraint text;
begin
  if p_offer is null or jsonb_typeof(p_offer) <> 'object'
     or v_scope is null or v_scope not in ('all', 'collections', 'products')
  then
    raise exception 'INVALID_INPUT';
  end if;

  if (v_scope = 'collections' and cardinality(v_collections) = 0)
     or (v_scope = 'products' and cardinality(v_products) = 0)
  then
    raise exception 'EMPTY_SCOPE';
  end if;

  begin
    if v_id is null then
      insert into public.offers (slug, title, discount_type, discount_value, scope, ends_at, sort_order)
      values (
        p_offer ->> 'slug', trim(p_offer ->> 'title'), p_offer ->> 'discount_type',
        (p_offer ->> 'discount_value')::integer, v_scope, (p_offer ->> 'ends_at')::timestamptz,
        (select coalesce(max(sort_order), 0) + 1 from public.offers)
      )
      returning id into v_id;
    else
      perform 1 from public.offers where id = v_id for update;
      if not found then
        raise exception 'OFFER_NOT_FOUND';
      end if;
    end if;

    update public.offers set
      slug = p_offer ->> 'slug',
      title = trim(p_offer ->> 'title'),
      discount_type = p_offer ->> 'discount_type',
      discount_value = (p_offer ->> 'discount_value')::integer,
      scope = v_scope,
      starts_at = (p_offer ->> 'starts_at')::timestamptz,
      ends_at = (p_offer ->> 'ends_at')::timestamptz,
      is_active = coalesce((p_offer ->> 'is_active')::boolean, true),
      show_in_bar = coalesce((p_offer ->> 'show_in_bar')::boolean, true),
      updated_by = p_admin_id
    where id = v_id
    returning * into v_offer;

    delete from public.offer_collections where offer_id = v_id;
    insert into public.offer_collections (offer_id, collection_id)
    select v_id, c from unnest(v_collections) c on conflict do nothing;

    delete from public.offer_products where offer_id = v_id;
    insert into public.offer_products (offer_id, product_id)
    select v_id, p from unnest(v_products) p on conflict do nothing;
  exception
    when unique_violation then
      get stacked diagnostics v_constraint = constraint_name;
      if v_constraint = 'offers_slug_key' then
        raise exception 'SLUG_TAKEN';
      end if;
      raise exception 'INVALID_INPUT';
    when check_violation or not_null_violation or foreign_key_violation
         or invalid_text_representation or invalid_datetime_format
         or datetime_field_overflow or numeric_value_out_of_range
         or invalid_parameter_value then
      raise exception 'INVALID_INPUT';
  end;

  if v_offer.discount_type = 'fixed' then
    select min(v.price_lkr) into v_min_price
    from public.product_variants v
    join public.products p on p.id = v.product_id
    where v.is_active and p.is_active and public.offer_covers(v_offer, p.id);
    if v_min_price is not null and v_offer.discount_value >= v_min_price then
      raise exception 'DISCOUNT_TOO_LARGE' using detail = v_min_price::text;
    end if;
  end if;

  return jsonb_build_object('offer_id', v_id, 'slug', v_offer.slug);
end;
$$;

revoke all on function public.save_offer(uuid, jsonb, uuid[], uuid[], uuid) from public, anon, authenticated;
grant execute on function public.save_offer(uuid, jsonb, uuid[], uuid[], uuid) to service_role;
