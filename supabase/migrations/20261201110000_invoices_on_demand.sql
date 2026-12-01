-- Invoices and receipts are built when their link is opened (app route
-- /api/invoices/[token], signed links valid 14 days) and never stored, so
-- there is nothing to keep in a table or a bucket. Their numbers come from
-- the order code (AYD-10482 -> INV-10482 / RCT-10482).

drop table public.invoices;

-- Supabase blocks direct deletes on storage tables unless this is set. The
-- bucket was never used, so it holds no objects.
set local storage.allow_delete_query = 'true';
delete from storage.buckets where id = 'invoices';
