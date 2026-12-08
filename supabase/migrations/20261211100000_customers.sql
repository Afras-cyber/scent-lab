-- Customers: one row per phone number (the order's phone, E.164), so the
-- admin can see who buys, how often and for how much. Customers still have
-- no accounts; the row is kept up to date from their latest order.
--
-- Orders link to it through a before-insert trigger, so create_order is
-- untouched and a refused order leaves nothing behind. Spend and order counts
-- are never stored: customer_summaries computes them from the orders, so they
-- always match (delivered orders only count as purchases).
-- Server only: RLS on, no grants to anon or authenticated.

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

-- Staff tags: lowercase, 1–24 characters, at most 10.
create function public.customer_tags_valid(p_tags text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select cardinality(p_tags) <= 10
    and not exists (
      select 1 from unnest(p_tags) t
      where t is null or char_length(t) not between 1 and 24 or t <> lower(t)
    );
$$;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  phone_e164 text not null unique check (phone_e164 ~ '^\+94\d{9}$'),
  -- From the latest order.
  name text not null check (char_length(name) between 1 and 80),
  email text,
  whatsapp_e164 text check (whatsapp_e164 ~ '^\+94\d{9}$'),
  address_line text not null,
  city text not null,
  district text not null,
  first_order_at timestamptz not null,
  last_order_at timestamptz not null,
  -- Staff only.
  notes text check (char_length(notes) <= 1000),
  tags text[] not null default '{}' check (public.customer_tags_valid(tags)),
  notes_updated_at timestamptz,
  notes_updated_by uuid references public.admin_users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index customers_name_idx on public.customers (lower(name));
create index customers_tags_idx on public.customers using gin (tags);
create trigger customers_updated_at before update on public.customers
  for each row execute function public.set_updated_at();

alter table public.customers enable row level security;
revoke all on public.customers from anon, authenticated;

alter table public.orders
  add column customer_id uuid references public.customers (id) on delete set null;
create index orders_customer_idx on public.orders (customer_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Backfill from existing orders
-- ---------------------------------------------------------------------------

insert into public.customers (
  phone_e164, name, email, whatsapp_e164, address_line, city, district,
  first_order_at, last_order_at
)
select distinct on (o.phone_e164)
  o.phone_e164, o.customer_name,
  (select e.email from public.orders e
   where e.phone_e164 = o.phone_e164 and e.email is not null
   order by e.created_at desc limit 1),
  o.whatsapp_e164, o.address_line, o.city, o.district,
  min(o.created_at) over (partition by o.phone_e164),
  max(o.created_at) over (partition by o.phone_e164)
from public.orders o
order by o.phone_e164, o.created_at desc;

-- Linking isn't an edit: keep the orders' updated_at.
alter table public.orders disable trigger orders_updated_at;
update public.orders o
set customer_id = c.id
from public.customers c
where c.phone_e164 = o.phone_e164 and o.customer_id is null;
alter table public.orders enable trigger orders_updated_at;

-- ---------------------------------------------------------------------------
-- Link every new order
-- ---------------------------------------------------------------------------

-- The latest order's name, WhatsApp number and address win; an order without
-- an email keeps the one on file.
create function public.link_order_customer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.customers as c (
    phone_e164, name, email, whatsapp_e164, address_line, city, district,
    first_order_at, last_order_at
  ) values (
    new.phone_e164, new.customer_name, new.email, new.whatsapp_e164,
    new.address_line, new.city, new.district, new.created_at, new.created_at
  )
  on conflict (phone_e164) do update set
    name = excluded.name,
    email = coalesce(excluded.email, c.email),
    whatsapp_e164 = excluded.whatsapp_e164,
    address_line = excluded.address_line,
    city = excluded.city,
    district = excluded.district,
    first_order_at = least(c.first_order_at, excluded.first_order_at),
    last_order_at = greatest(c.last_order_at, excluded.last_order_at)
  returning c.id into new.customer_id;
  return new;
end;
$$;
revoke all on function public.link_order_customer() from public, anon, authenticated;

create trigger orders_link_customer before insert on public.orders
  for each row execute function public.link_order_customer();

-- ---------------------------------------------------------------------------
-- Reads
-- ---------------------------------------------------------------------------

-- Every customer with their order counts and spend. Delivered orders are the
-- purchases; open orders are those still on their way.
create view public.customer_summaries
with (security_invoker = true)
as
select
  c.id, c.phone_e164, c.name, c.email, c.whatsapp_e164,
  c.address_line, c.city, c.district,
  c.first_order_at, c.last_order_at,
  c.notes, c.tags, c.notes_updated_at, c.notes_updated_by,
  count(o.id)::integer as all_orders,
  (count(o.id) filter (where o.status = 'delivered'))::integer as delivered_orders,
  coalesce(sum(o.total_lkr) filter (where o.status = 'delivered'), 0)::integer as spend_lkr,
  (count(o.id) filter (
    where o.status not in ('delivered', 'cancelled', 'returned')
  ))::integer as open_orders,
  max(o.created_at) filter (where o.status = 'delivered') as last_delivered_at
from public.customers c
left join public.orders o on o.customer_id = c.id
group by c.id;

revoke all on public.customer_summaries from anon, authenticated;
grant select on public.customer_summaries to service_role;

-- The best customers by delivered spend, for orders placed since p_since
-- (null: all time). Ties go to more orders, then the latest order.
create function public.top_customers(
  p_since timestamptz default null,
  p_limit integer default 5
)
returns table (
  id uuid,
  name text,
  phone_e164 text,
  orders integer,
  spend_lkr integer
)
language sql
stable
set search_path = ''
as $$
  select c.id, c.name, c.phone_e164,
    count(*)::integer, sum(o.total_lkr)::integer
  from public.orders o
  join public.customers c on c.id = o.customer_id
  where o.status = 'delivered'
    and (p_since is null or o.created_at >= p_since)
  group by c.id
  order by sum(o.total_lkr) desc, count(*) desc, max(o.created_at) desc
  limit least(greatest(coalesce(p_limit, 5), 1), 50);
$$;
revoke all on function public.top_customers(timestamptz, integer) from public, anon, authenticated;
grant execute on function public.top_customers(timestamptz, integer) to service_role;
revoke all on function public.customer_tags_valid(text[]) from public, anon, authenticated;
