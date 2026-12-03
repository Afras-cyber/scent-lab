-- Admin settings (spec §5.1 runtime settings, Phase 4). Called by the admin
-- server action after requireAdmin("settings"); only service_role may
-- execute it. New error codes: ZONE_NOT_FOUND, NO_ACTIVE_ZONE.

-- ---------------------------------------------------------------------------
-- save_delivery_settings
-- ---------------------------------------------------------------------------
-- Saves the free-delivery threshold and every district's fee, delivery time
-- and on/off in one transaction, so checkout never sees half an edit.
--
-- p_zones: [{"id", "fee_lkr", "estimated_days", "is_active"}, ...]. Districts
--          are fixed (the 25 in the seed); only these three columns change.
-- At least one district must stay on, or nobody could check out.

create function public.save_delivery_settings(
  p_free_threshold_lkr integer,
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
  if p_free_threshold_lkr is null or p_free_threshold_lkr not between 0 and 10000000
     or p_zones is null or jsonb_typeof(p_zones) <> 'array'
     or jsonb_array_length(p_zones) not between 1 and 100
  then
    raise exception 'INVALID_INPUT';
  end if;

  for v_zone in select value from jsonb_array_elements(p_zones) loop
    if jsonb_typeof(v_zone -> 'fee_lkr') <> 'number'
       or (v_zone ->> 'fee_lkr')::numeric not between 0 and 100000
       or (v_zone ->> 'fee_lkr')::numeric <> trunc((v_zone ->> 'fee_lkr')::numeric)
       or coalesce(char_length(trim(v_zone ->> 'estimated_days')), 0) not between 1 and 40
       or jsonb_typeof(v_zone -> 'is_active') <> 'boolean'
       or coalesce(v_zone ->> 'id', '') !~ '^[0-9a-f-]{36}$'
    then
      raise exception 'INVALID_INPUT';
    end if;

    update public.delivery_zones
    set fee_lkr = (v_zone ->> 'fee_lkr')::integer,
        estimated_days = trim(v_zone ->> 'estimated_days'),
        is_active = (v_zone ->> 'is_active')::boolean
    where id = (v_zone ->> 'id')::uuid;
    if not found then
      raise exception 'ZONE_NOT_FOUND';
    end if;
  end loop;

  if not exists (select 1 from public.delivery_zones where is_active) then
    raise exception 'NO_ACTIVE_ZONE';
  end if;

  insert into public.site_settings (key, value, is_public, updated_by)
  values ('free_delivery_threshold_lkr', to_jsonb(p_free_threshold_lkr), true, p_admin_id)
  on conflict (key) do update
    set value = excluded.value, is_public = true, updated_by = excluded.updated_by;
end;
$$;

revoke all on function public.save_delivery_settings(integer, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.save_delivery_settings(integer, jsonb, uuid) to service_role;
