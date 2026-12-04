-- admin_users_keep_an_admin: the shop always keeps an active admin.
begin;
select plan(7);

insert into public.admin_users (id, email, name, password_hash, role) values
  ('00000000-0000-0000-0000-00000000b001', 'owner@ayad.test', 'Owner', 'x', 'admin'),
  ('00000000-0000-0000-0000-00000000b002', 'second@ayad.test', 'Second', 'x', 'admin'),
  ('00000000-0000-0000-0000-00000000b003', 'helper@ayad.test', 'Helper', 'x', 'staff');
-- Accounts made with admin:create (the seed has none) sit out the test.
update public.admin_users set is_active = false where email not like '%@ayad.test';

set local role service_role;

select lives_ok(
  $$ update public.admin_users set role = 'staff' where email = 'second@ayad.test' $$,
  'an admin can be demoted while another stays'
);
select throws_ok(
  $$ update public.admin_users set role = 'staff' where email = 'owner@ayad.test' $$,
  'LAST_ADMIN', 'the last admin cannot be demoted'
);
select throws_ok(
  $$ update public.admin_users set is_active = false where email = 'owner@ayad.test' $$,
  'LAST_ADMIN', 'the last admin cannot be deactivated'
);
select throws_ok(
  $$ delete from public.admin_users where email = 'owner@ayad.test' $$,
  'LAST_ADMIN', 'the last admin cannot be deleted'
);
select lives_ok(
  $$ update public.admin_users set name = 'Owner Two', failed_login_count = 0 where email = 'owner@ayad.test' $$,
  'other changes to the last admin still work'
);
select lives_ok(
  $$ update public.admin_users set is_active = false where email = 'helper@ayad.test' $$,
  'staff accounts can be deactivated'
);

-- An inactive admin doesn't count.
update public.admin_users set role = 'admin', is_active = false where email = 'second@ayad.test';
select throws_ok(
  $$ update public.admin_users set role = 'staff' where email = 'owner@ayad.test' $$,
  'LAST_ADMIN', 'inactive admins do not count'
);

select * from finish();
