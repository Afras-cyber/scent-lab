-- Customer reviews (spec §21 q5): only for delivered orders, one per product
-- per order, moderated before they show. Customers have no accounts: Track
-- Order (Order ID + phone) hands out a signed token per item, the server
-- checks it, then calls submit_review. New error codes: NOT_REVIEWABLE,
-- ALREADY_REVIEWED.

create unique index reviews_order_product_key on public.reviews (order_id, product_id)
  where order_id is not null;

-- Who approved or rejected a review, and when (the moderation log).
alter table public.reviews
  add column moderated_by uuid references public.admin_users (id) on delete set null,
  add column moderated_at timestamptz;

-- ---------------------------------------------------------------------------
-- submit_review
-- ---------------------------------------------------------------------------
-- Returns {"review_id"}. The review is pending and verified (it comes from a
-- real delivered order).

create function public.submit_review(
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
  if p_order_id is null or p_product_id is null
     or coalesce(char_length(trim(p_customer_name)), 0) not between 2 and 80
     or p_rating is null or p_rating not between 1 and 5
     or coalesce(char_length(trim(p_body)), 0) not between 10 and 2000
     or (p_title is not null and char_length(p_title) > 120)
     or (p_location is not null and char_length(p_location) > 80)
  then
    raise exception 'INVALID_INPUT';
  end if;

  if not exists (
    select 1
    from public.orders o
    join public.order_items i on i.order_id = o.id
    join public.product_variants v on v.id = i.variant_id
    where o.id = p_order_id and o.status = 'delivered' and v.product_id = p_product_id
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

revoke all on function public.submit_review(uuid, uuid, text, smallint, text, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_review(uuid, uuid, text, smallint, text, text, text)
  to service_role;
