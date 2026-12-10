-- Reviews from WhatsApp. Additive only: no data is changed or removed.
--   * Shop reviews: `product_id` may be null (about service and delivery, not
--     one perfume). They never touch a product's rating
--     (refresh_product_rating already skips null ids).
--   * Staff add reviews received on WhatsApp (`source = 'whatsapp'`,
--     `added_by`), with an optional voice note and chat screenshot stored in
--     the public `reviews` bucket.
--   * Customers review from a WhatsApp link; submit_review accepts a null
--     product for the "How was our service?" card, once per order.

alter table public.reviews alter column product_id drop not null;

alter table public.reviews
  add column source text not null default 'website' check (source in ('website', 'whatsapp')),
  add column audio_path text check (char_length(audio_path) <= 300),
  add column audio_seconds smallint check (audio_seconds between 1 and 600),
  add column image_path text check (char_length(image_path) <= 300),
  add column added_by uuid references public.admin_users (id) on delete set null,
  add constraint reviews_audio_complete check ((audio_path is null) = (audio_seconds is null));

-- One shop review per order (the per-product index covers product reviews).
create unique index reviews_order_shop_key on public.reviews (order_id)
  where product_id is null and order_id is not null;

-- Shop reviews on the home page.
create index reviews_shop_status_idx on public.reviews (status, created_at desc)
  where product_id is null;

-- The new display columns are public on approved rows, like the rest.
grant select (source, audio_path, audio_seconds, image_path) on public.reviews to anon, authenticated;

-- ---------------------------------------------------------------------------
-- submit_review: a null product is a shop review (still a delivered order).
-- ---------------------------------------------------------------------------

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
    if not exists (select 1 from public.orders o where o.id = p_order_id and o.status = 'delivered') then
      raise exception 'NOT_REVIEWABLE';
    end if;
  elsif not exists (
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

-- ---------------------------------------------------------------------------
-- Storage: voice notes (converted to AAC .m4a on the server) and chat
-- screenshots (WebP). Public like product photos; only the server writes.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reviews', 'reviews', true, 5242880, array['image/webp', 'audio/mp4'])
on conflict (id) do nothing;
