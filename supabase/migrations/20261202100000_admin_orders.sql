-- Admin order handling (spec §20, Phase 4). Both functions are called by
-- admin server actions after requireAdmin("orders"); only service_role may
-- execute them. New error codes: STATUS_CHANGED, INVALID_TRANSITION,
-- AMOUNT_EXCEEDS_BALANCE.

-- ---------------------------------------------------------------------------
-- update_order_status
-- ---------------------------------------------------------------------------
-- Moves an order along pending → confirmed → packed → dispatched → delivered
-- (skipping steps is allowed, going back is not). Orders can be cancelled
-- until they are dispatched, and returned once dispatched. Cancelling puts the
-- stock back; a return does not (staff check the bottle and restock by hand).
--
-- p_from is the status the staff member saw: if someone else changed the
-- order in the meantime, nothing happens and STATUS_CHANGED is raised.
-- Returns {"status", "event_id"}.

create function public.update_order_status(
  p_order_id uuid,
  p_from public.order_status,
  p_to public.order_status,
  p_changed_by uuid,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  flow constant public.order_status[] := array['pending', 'confirmed', 'packed', 'dispatched', 'delivered']::public.order_status[];
  target public.orders;
  from_step integer;
  to_step integer;
  v_event_id uuid;
begin
  if p_order_id is null or p_from is null or p_to is null
     or (p_note is not null and char_length(p_note) > 300)
  then
    raise exception 'INVALID_INPUT';
  end if;

  select * into target from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;
  if target.status <> p_from then
    raise exception 'STATUS_CHANGED' using detail = target.status::text;
  end if;

  from_step := array_position(flow, p_from);
  to_step := array_position(flow, p_to);
  if not (
    (from_step is not null and to_step is not null and to_step > from_step)
    or (p_to = 'cancelled' and p_from in ('pending', 'confirmed', 'packed'))
    or (p_to = 'returned' and p_from in ('dispatched', 'delivered'))
  ) then
    raise exception 'INVALID_TRANSITION';
  end if;

  update public.orders set status = p_to where id = p_order_id;

  insert into public.order_events (order_id, status, note, created_by)
  values (p_order_id, p_to, nullif(trim(p_note), ''), p_changed_by)
  returning id into v_event_id;

  if p_to = 'cancelled' then
    -- Lock in id order, like create_order, to avoid deadlocks with checkout.
    perform 1 from public.product_variants
    where id in (select variant_id from public.order_items where order_id = p_order_id)
    order by id for update;

    update public.product_variants v
    set stock = v.stock + i.quantity
    from (
      select variant_id, sum(quantity)::integer as quantity
      from public.order_items
      where order_id = p_order_id and variant_id is not null
      group by variant_id
    ) i
    where v.id = i.variant_id;
  end if;

  return jsonb_build_object('status', p_to, 'event_id', v_event_id);
end;
$$;

revoke all on function public.update_order_status(uuid, public.order_status, public.order_status, uuid, text)
  from public, anon, authenticated;
grant execute on function public.update_order_status(uuid, public.order_status, public.order_status, uuid, text)
  to service_role;

-- ---------------------------------------------------------------------------
-- record_payment: refuse more than the balance
-- ---------------------------------------------------------------------------
-- Same as before, plus AMOUNT_EXCEEDS_BALANCE, so a double click or two staff
-- members recording the same transfer can't count it twice.

create or replace function public.record_payment(
  p_order_id uuid,
  p_amount_lkr integer,
  p_method public.payment_method,
  p_recorded_by uuid,
  p_reference text default null,
  p_slip_path text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.orders;
  v_payment_id uuid;
  v_paid integer;
  v_status public.payment_status;
begin
  if p_order_id is null or p_amount_lkr is null or p_amount_lkr <= 0 or p_method is null
     or (p_reference is not null and char_length(p_reference) > 100)
  then
    raise exception 'INVALID_INPUT';
  end if;

  select * into target from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;
  if target.status = 'cancelled' then
    raise exception 'ORDER_CANCELLED';
  end if;

  select coalesce(sum(amount_lkr), 0)::integer into v_paid from public.payments where order_id = p_order_id;
  if v_paid + p_amount_lkr > target.total_lkr then
    raise exception 'AMOUNT_EXCEEDS_BALANCE' using detail = (target.total_lkr - v_paid)::text;
  end if;

  insert into public.payments (order_id, method, amount_lkr, reference, slip_path, recorded_by)
  values (p_order_id, p_method, p_amount_lkr, nullif(trim(p_reference), ''), p_slip_path, p_recorded_by)
  returning id into v_payment_id;

  v_paid := v_paid + p_amount_lkr;
  v_status := case when v_paid >= target.total_lkr then 'paid' else target.payment_status end;

  if v_status is distinct from target.payment_status then
    update public.orders set payment_status = v_status where id = p_order_id;
  end if;

  return jsonb_build_object('payment_id', v_payment_id, 'payment_status', v_status, 'paid_lkr', v_paid);
end;
$$;
