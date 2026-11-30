-- record_admin_login: lockout after 5 failures, reset on success, server only.
begin;
select plan(7);

insert into public.admin_users (id, email, name, password_hash, role)
values ('00000000-0000-0000-0000-00000000a001', 'lock-test@ayad.test', 'Lock Test', 'x', 'staff');

set local role service_role;

select public.record_admin_login('00000000-0000-0000-0000-00000000a001', false)
from generate_series(1, 4);
select is(
  (select failed_login_count from public.admin_users where email = 'lock-test@ayad.test'),
  4, 'failures are counted'
);
select is(
  (select locked_until from public.admin_users where email = 'lock-test@ayad.test'),
  null, 'not locked before the fifth failure'
);

select public.record_admin_login('00000000-0000-0000-0000-00000000a001', false);
select ok(
  (select locked_until > now() + interval '14 minutes' from public.admin_users where email = 'lock-test@ayad.test'),
  'the fifth failure locks the account for 15 minutes'
);
select is(
  (select failed_login_count from public.admin_users where email = 'lock-test@ayad.test'),
  0, 'the count restarts after a lock'
);

select public.record_admin_login('00000000-0000-0000-0000-00000000a001', true);
select ok(
  (select locked_until is null and last_login_at is not null from public.admin_users where email = 'lock-test@ayad.test'),
  'success clears the lock and records the login'
);

reset role;
set local role anon;
select throws_ok(
  $$select public.record_admin_login('00000000-0000-0000-0000-00000000a001', true)$$,
  '42501', null, 'anon cannot call it'
);
reset role;
set local role authenticated;
select throws_ok(
  $$select public.record_admin_login('00000000-0000-0000-0000-00000000a001', true)$$,
  '42501', null, 'authenticated cannot call it'
);

select * from finish();
rollback;
