-- save_product and delete_product, as the server.
begin;
select plan(14);

set local role service_role;

create temporary table t_saved (name text primary key, body jsonb);

insert into t_saved
select 'new', public.save_product(
  null,
  '{"slug": "test-oud-noir", "name": " Test Oud Noir ", "gender": "men", "occasions": ["office"],
    "seasons": ["winter"], "projection": 4, "is_active": false}'::jsonb,
  '[{"label": "6ml attar", "sku": "tst-on-06", "price_lkr": 1490, "compare_at_lkr": null, "stock": 10},
    {"label": "12ml attar", "sku": "TST-ON-12", "price_lkr": 2490, "compare_at_lkr": 2990, "stock": 5}]'::jsonb,
  array[(select id from public.collections order by sort_order limit 1)],
  jsonb_build_array(jsonb_build_object('note_id', (select id from public.notes order by slug limit 1), 'tier', 'base'))
);

create temporary table t_product as
select (body ->> 'product_id')::uuid as id from t_saved where name = 'new';

select is((select name from public.products where id = (select id from t_product)), 'Test Oud Noir', 'creates the product, trimmed');
select is((select count(*) from public.product_variants where product_id = (select id from t_product)), 2::bigint, 'creates the variants');
select is((select sku from public.product_variants where product_id = (select id from t_product) and sort_order = 0), 'TST-ON-06', 'SKUs are upper-cased');
select is((select count(*) from public.product_collections where product_id = (select id from t_product)), 1::bigint, 'links the collection');
select is((select tier from public.product_notes where product_id = (select id from t_product)), 'base', 'keeps the note tier');

-- Stock moves by the difference: 2 sold while the form was open.
update public.product_variants set stock = stock - 2 where sku = 'TST-ON-06';
select public.save_product(
  (select id from t_product),
  '{"slug": "test-oud-noir", "name": "Test Oud Noir"}'::jsonb,
  jsonb_build_array(jsonb_build_object(
    'id', (select id from public.product_variants where sku = 'TST-ON-06'),
    'label', '6ml attar', 'sku', 'TST-ON-06', 'price_lkr', 1490, 'stock', 15, 'stock_seen', 10)),
  '{}', '[]'
);
select is((select stock from public.product_variants where sku = 'TST-ON-06'), 13, 'stock changes by the edit, keeping sales made meanwhile');
select is((select count(*) from public.product_variants where product_id = (select id from t_product)), 1::bigint, 'removed variants are deleted');
select is((select count(*) from public.product_notes where product_id = (select id from t_product)), 0::bigint, 'notes are replaced');

-- Rejections.
select throws_ok(
  $$select public.save_product(null, '{"slug": "oud-royale", "name": "Copy"}', '[{"label": "6ml", "price_lkr": 1, "stock": 1}]', '{}', '[]')$$,
  'P0001', 'SLUG_TAKEN', 'slugs are unique'
);
select throws_ok(
  $$select public.save_product(null, '{"slug": "sku-clash", "name": "Clash"}', '[{"label": "6ml", "sku": "AYD-OR-12", "price_lkr": 1, "stock": 1}]', '{}', '[]')$$,
  'P0001', 'SKU_TAKEN', 'SKUs are unique'
);
select throws_ok(
  format($$select public.save_product('%s', '{"slug": "test-oud-noir", "name": "Test Oud Noir"}', '[{"id": "%s", "label": "6ml", "price_lkr": 1490, "stock": 0, "stock_seen": 20}]', '{}', '[]')$$,
    (select id from t_product), (select id from public.product_variants where sku = 'TST-ON-06')),
  'P0001', 'STOCK_CONFLICT', 'stock cannot go below zero'
);
select throws_ok(
  $$select public.save_product(null, '{"slug": "Bad Slug", "name": "Bad"}', '[{"label": "6ml", "price_lkr": 1, "stock": 1}]', '{}', '[]')$$,
  'P0001', 'INVALID_INPUT', 'slugs must be url-safe'
);

-- Delete: unused products only.
select is(public.delete_product((select id from t_product)) ->> 'slug', 'test-oud-noir', 'an unused product can be deleted');
select throws_ok(
  format($$select public.delete_product('%s')$$, (select id from public.products where slug = 'oud-royale')),
  'P0001', 'PRODUCT_IN_USE', 'a reviewed or ordered product cannot be deleted'
);

reset role;
select * from finish();
rollback;
