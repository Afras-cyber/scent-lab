-- rate_limit_hit / _remaining / _reset: fixed window per key, server only.
begin;
select plan(10);

set local role service_role;

select is(public.rate_limit_remaining('test:a', 3), 3, 'an unknown key has the full limit');

select ok((select ok from public.rate_limit_hit('test:a', 3, 600)), 'first hit is allowed');
select ok((select ok from public.rate_limit_hit('test:a', 3, 600)), 'second hit is allowed');
select is(public.rate_limit_remaining('test:a', 3), 1, 'remaining counts down without counting');
select ok((select ok from public.rate_limit_hit('test:a', 3, 600)), 'the hit at the limit is allowed');
select ok(not (select ok from public.rate_limit_hit('test:a', 3, 600)), 'the next hit is refused');
select ok((select ok from public.rate_limit_hit('test:b', 3, 600)), 'other keys have their own count');

select public.rate_limit_reset('test:a');
select is(public.rate_limit_remaining('test:a', 3), 3, 'reset clears the key');

reset role;
update public.rate_limits set count = 99, window_end = now() - interval '1 second' where key = 'test:b';
set local role service_role;
select ok((select ok from public.rate_limit_hit('test:b', 3, 600)), 'an expired window starts again');

reset role;
set local role anon;
select throws_ok(
  $$select * from public.rate_limit_hit('test:c', 3, 600)$$,
  '42501', null, 'anon cannot call it'
);

select * from finish();
rollback;
