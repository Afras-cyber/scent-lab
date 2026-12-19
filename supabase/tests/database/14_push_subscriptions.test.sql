-- Push subscriptions: server only, one row per endpoint, gone with the account.
begin;
select plan(5);

set local role service_role;

insert into public.admin_users (id, email, name, role, password_hash)
values ('00000000-0000-0000-0000-00000000a1e7', 'push-test@ayad.lk', 'Push Test', 'staff', 'x');

insert into public.push_subscriptions (admin_user_id, endpoint, p256dh, auth, device)
values ('00000000-0000-0000-0000-00000000a1e7', 'https://push.example/one', 'key', 'secret', 'Chrome on Android');

select throws_ok(
  $$insert into public.push_subscriptions (admin_user_id, endpoint, p256dh, auth)
    values ('00000000-0000-0000-0000-00000000a1e7', 'https://push.example/one', 'key', 'secret')$$,
  '23505', null, 'one row per endpoint'
);

select throws_ok(
  $$insert into public.push_subscriptions (admin_user_id, endpoint, p256dh, auth)
    values ('00000000-0000-0000-0000-00000000a1e7', 'http://push.example/two', 'key', 'secret')$$,
  '23514', null, 'endpoints must be https'
);

delete from public.admin_users where id = '00000000-0000-0000-0000-00000000a1e7';
select is(
  (select count(*)::integer from public.push_subscriptions where endpoint = 'https://push.example/one'),
  0,
  'deleting the account removes its devices'
);

set local role anon;
select throws_ok('select 1 from public.push_subscriptions', '42501', null, 'anon cannot read subscriptions');

set local role authenticated;
select throws_ok('select 1 from public.push_subscriptions', '42501', null, 'authenticated cannot read subscriptions');

select * from finish();
rollback;
