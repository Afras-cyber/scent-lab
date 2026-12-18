-- Reviews from dispatch onwards.
--
-- Staff can send the "Ask for review" WhatsApp link once an order is
-- dispatched, not only once it is delivered, so submit_review accepts
-- dispatched and delivered orders. Pending, confirmed and packed orders, and
-- cancelled or returned ones, still raise NOT_REVIEWABLE. Same signature and
-- grants; only the two status checks change.

create or replace function public.submit_review(
  p_order_id uuid,
  p_product_id uuid,
  p_customer_name text,
  p_rating smallint,
  p_body text,
  p_title text default null,
  p_location text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_review_id uuid;
begin
  if p_order_id is null
     or coalesce(char_length(trim(p_customer_name)), 0) not between 2 and 80
     or p_rating is null or p_rating not between 1 and 5
     or coalesce(char_length(trim(p_body)), 0) not between 10 and 2000
     or (p_title is not null and char_length(p_title) > 120)
     or (p_location is not null and char_length(p_location) > 80)
  then
    raise exception 'INVALID_INPUT';
  end if;

  if p_product_id is null then
    if not exists (select 1 from public.orders o where o.id = p_order_id and o.status in ('dispatched', 'delivered')) then
      raise exception 'NOT_REVIEWABLE';
    end if;
  elsif not exists (
    select 1
    from public.orders o
    join public.order_items i on i.order_id = o.id
    join public.product_variants v on v.id = i.variant_id
    where o.id = p_order_id and o.status in ('dispatched', 'delivered') and v.product_id = p_product_id
  ) then
    raise exception 'NOT_REVIEWABLE';
  end if;

  begin
    insert into public.reviews (product_id, order_id, customer_name, location, rating, title, body, is_verified, status)
    values (
      p_product_id, p_order_id, trim(p_customer_name), nullif(trim(p_location), ''), p_rating,
      nullif(trim(p_title), ''), trim(p_body), true, 'pending'
    )
    returning id into v_review_id;
  exception
    when unique_violation then
      raise exception 'ALREADY_REVIEWED';
  end;

  return jsonb_build_object('review_id', v_review_id);
end;
$$;
