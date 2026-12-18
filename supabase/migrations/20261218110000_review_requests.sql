-- When staff sent the "Ask for review" WhatsApp link, and who.
--
-- The admin order page shows a banner on dispatched and delivered orders
-- until the request is sent, then "sent … by …". Orders stay service-role
-- only, so no grants.

alter table public.orders
  add column review_requested_at timestamptz,
  add column review_requested_by uuid references public.admin_users (id) on delete set null;
