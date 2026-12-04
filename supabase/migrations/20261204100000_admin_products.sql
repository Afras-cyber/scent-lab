-- Admin product editing (spec §20, Phase 4). Called by admin server actions
-- after requireAdmin("catalog"); only service_role may execute them. New
-- error codes: PRODUCT_NOT_FOUND, SLUG_TAKEN, SKU_TAKEN, STOCK_CONFLICT,
-- PRODUCT_IN_USE.

-- ---------------------------------------------------------------------------
-- save_product
-- ---------------------------------------------------------------------------
-- Creates (p_product_id null) or updates a product with its variants,
-- collections and notes in one transaction.
--
-- p_product:  {"slug", "name", "short_description", "description", "gender",
--              "occasions": [], "concentration", "longevity", "projection",
--              "sweetness", "freshness", "seasons": [], "scent_story",
--              "is_active", "is_featured"}
-- p_variants: [{"id"?, "label", "sku", "price_lkr", "compare_at_lkr",
--              "stock", "stock_seen"?, "is_active"}, ...] in display order.
--             Variants of the product missing from the list are deleted
--             (order_items keep their snapshot). For an existing variant the
--             stock changes by (stock - stock_seen), so orders placed while
--             the form was open are not overwritten.
-- p_notes:    [{"note_id", "tier"}, ...] in display order.
-- Returns {"product_id", "slug", "old_slug"}.

create function public.save_product(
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
      is_featured = coalesce((p_product ->> 'is_featured')::boolean, false)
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
-- delete_product
-- ---------------------------------------------------------------------------
-- Only for products nobody has ordered or reviewed (mistakes, duplicates).
-- Anything else is archived with is_active = false, which keeps the order
-- history and reviews. Returns {"slug", "image_paths": [...]}, so the server
-- can remove the uploaded images from storage.

create function public.delete_product(p_product_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text;
  v_paths text[];
begin
  select slug into v_slug from public.products where id = p_product_id for update;
  if not found then
    raise exception 'PRODUCT_NOT_FOUND';
  end if;

  if exists (
       select 1 from public.order_items i
       join public.product_variants v on v.id = i.variant_id
       where v.product_id = p_product_id
     )
     or exists (select 1 from public.reviews where product_id = p_product_id)
  then
    raise exception 'PRODUCT_IN_USE';
  end if;

  select coalesce(array_agg(path), '{}') into v_paths
  from public.product_images where product_id = p_product_id and path !~ '^/';

  delete from public.products where id = p_product_id;
  return jsonb_build_object('slug', v_slug, 'image_paths', to_jsonb(v_paths));
end;
$$;

revoke all on function public.save_product(uuid, jsonb, jsonb, uuid[], jsonb) from public, anon, authenticated;
revoke all on function public.delete_product(uuid) from public, anon, authenticated;
grant execute on function public.save_product(uuid, jsonb, jsonb, uuid[], jsonb) to service_role;
grant execute on function public.delete_product(uuid) to service_role;
