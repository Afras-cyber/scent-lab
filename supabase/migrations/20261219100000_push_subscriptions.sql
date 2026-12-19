-- Web Push: the devices where staff turned on new-order alerts.
--
-- One row per browser subscription (`endpoint` is unique; a device that
-- someone else signs in on is re-linked to them). Server code sends to the
-- active accounts that can see orders and deletes rows the push service
-- reports gone (404/410). Service role only: no grants.

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references public.admin_users (id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%' and length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) between 1 and 200),
  auth text not null check (length(auth) between 1 and 100),
  -- A short label such as "Chrome on Android", for staff to recognise it.
  device text not null default '' check (length(device) <= 60),
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create index push_subscriptions_admin_idx on public.push_subscriptions (admin_user_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
