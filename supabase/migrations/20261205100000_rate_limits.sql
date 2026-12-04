-- Rate limits (spec §15) in Postgres instead of Redis: one row per key with a
-- fixed window. Keys are hashed by the server (`src/lib/rate-limit.ts`), so no
-- raw IPs are stored. Unlogged: fast, and losing counts after a crash is fine.

create unlogged table public.rate_limits (
  key text primary key,
  count integer not null,
  window_end timestamptz not null
);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- Counts one hit. A single upsert, so parallel requests can't race past the
-- limit. About 1 in 100 calls also clears expired rows, so no cron is needed.
create or replace function public.rate_limit_hit(p_key text, p_limit integer, p_window_sec integer)
returns table (ok boolean, reset_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_key is null or length(p_key) not between 1 and 128
     or p_limit is null or p_limit < 1
     or p_window_sec is null or p_window_sec < 1 then
    raise exception 'INVALID_INPUT';
  end if;

  if random() < 0.01 then
    delete from public.rate_limits where window_end <= now();
  end if;

  return query
  insert into public.rate_limits as r (key, count, window_end)
  values (p_key, 1, now() + make_interval(secs => p_window_sec))
  on conflict (key) do update
  set count = case when r.window_end <= now() then 1 else r.count + 1 end,
      window_end = case when r.window_end <= now() then excluded.window_end else r.window_end end
  returning r.count <= p_limit, r.window_end;
end;
$$;

-- Hits left in the current window, without counting one.
create or replace function public.rate_limit_remaining(p_key text, p_limit integer)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select greatest(0, p_limit - coalesce(
    (select r.count from public.rate_limits r where r.key = p_key and r.window_end > now()),
    0
  ));
$$;

create or replace function public.rate_limit_reset(p_key text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.rate_limits where key = p_key;
$$;

-- Only the server (service_role) may call them.
revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.rate_limit_remaining(text, integer) from public, anon, authenticated;
revoke all on function public.rate_limit_reset(text) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
grant execute on function public.rate_limit_remaining(text, integer) to service_role;
grant execute on function public.rate_limit_reset(text) to service_role;
