-- Server code (the secret key, role service_role) reads and writes every
-- table: checkout, Track Order, invoices and the whole admin panel.
-- service_role bypasses RLS but still needs table privileges. The local
-- stack grants them by default; newer hosted projects don't, so every table
-- query from the server failed there with "permission denied". Grant them
-- explicitly, now and for tables later migrations create.
-- anon and authenticated are untouched: their grants stay as in the RLS
-- migration (deny by default).

grant usage on schema public to service_role;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select, update on all sequences in schema public to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select, update on sequences to service_role;
