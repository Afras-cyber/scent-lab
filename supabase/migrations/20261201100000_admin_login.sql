-- Admin login attempts (spec §9). The server checks the password, then
-- records the result here in one statement, so parallel attempts can't race
-- past the lockout: 5 failures in a row lock the account for 15 minutes.

create or replace function public.record_admin_login(p_admin_id uuid, p_success boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_success then
    update public.admin_users
    set failed_login_count = 0, locked_until = null, last_login_at = now()
    where id = p_admin_id;
  else
    update public.admin_users
    set failed_login_count = case when failed_login_count + 1 >= 5 then 0 else failed_login_count + 1 end,
        locked_until = case when failed_login_count + 1 >= 5 then now() + interval '15 minutes' else locked_until end
    where id = p_admin_id;
  end if;
end;
$$;

-- Only the server (service_role) may call it.
revoke all on function public.record_admin_login(uuid, boolean) from public, anon, authenticated;
grant execute on function public.record_admin_login(uuid, boolean) to service_role;
