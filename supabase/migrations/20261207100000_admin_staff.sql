-- Staff accounts managed at /admin/staff (spec §9).

-- Sessions signed in before this moment are refused (`requireAdmin` compares
-- it with the session's sign-in time), so a new password signs out every
-- device. The server sets it, so it shares a clock with the session.
alter table public.admin_users
  add column password_changed_at timestamptz not null default now();

-- The shop always keeps an active admin: demoting, deactivating or deleting
-- the last one fails with LAST_ADMIN. The lock makes two admins demoting each
-- other at once take turns, so the second sees the first's change.
create or replace function public.admin_users_keep_an_admin()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.role = 'admin' and old.is_active
     and (tg_op = 'DELETE' or new.role <> 'admin' or not new.is_active) then
    perform pg_advisory_xact_lock(hashtext('public.admin_users_keep_an_admin'));
    if not exists (
      select 1 from public.admin_users
      where role = 'admin' and is_active and id <> old.id
    ) then
      raise exception 'LAST_ADMIN';
    end if;
  end if;
  return coalesce(new, old);
end;
$$;

revoke all on function public.admin_users_keep_an_admin() from public, anon, authenticated;

create trigger admin_users_keep_an_admin
  before update of role, is_active or delete on public.admin_users
  for each row execute function public.admin_users_keep_an_admin();
