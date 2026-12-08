import "server-only";

import type { OrderStatus, PaymentStatus } from "@/features/orders/status";
import { parseOrderQuery } from "@/features/orders/quick-search";
import { requireAdmin } from "@/lib/auth/guards";
import { startOfMonthColombo } from "@/lib/colombo-time";
import { likePattern } from "@/lib/like-pattern";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import type { CustomerListParams, CustomerSort } from "./schemas";

// Admin only (area `customers`). Everything is live: counts and spend come
// from the `customer_summaries` view, computed from the orders.

export const CUSTOMERS_PER_PAGE = 20;

export type CustomerListRow = {
  id: string;
  name: string;
  phone: string;
  city: string;
  district: string;
  tags: string[];
  deliveredOrders: number;
  allOrders: number;
  spend: number;
  lastOrderAt: string;
};

const LIST_COLUMNS = `id, name, phone_e164, city, district, tags,
  delivered_orders, all_orders, spend_lkr, last_order_at`;

type ListRow = {
  id: string;
  name: string;
  phone_e164: string;
  city: string;
  district: string;
  tags: string[];
  delivered_orders: number | null;
  all_orders: number | null;
  spend_lkr: number | null;
  last_order_at: string;
};

const toListRow = (c: ListRow): CustomerListRow => ({
  id: c.id,
  name: c.name,
  phone: c.phone_e164,
  city: c.city,
  district: c.district,
  tags: c.tags,
  deliveredOrders: c.delivered_orders ?? 0,
  allOrders: c.all_orders ?? 0,
  spend: c.spend_lkr ?? 0,
  lastOrderAt: c.last_order_at,
});

const SORTS: Record<
  CustomerSort,
  { column: keyof ListRow; ascending: boolean }[]
> = {
  spend: [
    { column: "spend_lkr", ascending: false },
    { column: "delivered_orders", ascending: false },
  ],
  orders: [
    { column: "delivered_orders", ascending: false },
    { column: "spend_lkr", ascending: false },
  ],
  recent: [{ column: "last_order_at", ascending: false }],
  name: [{ column: "name", ascending: true }],
};

/**
 * One page of customers. `q` finds part of the phone (from 3 digits) or of
 * the name; `tag` keeps customers with that tag.
 */
export async function listCustomers(
  params: CustomerListParams,
): Promise<{ rows: CustomerListRow[]; total: number }> {
  await requireAdmin("customers");
  let query = createSupabaseAdminClient()
    .from("customer_summaries")
    .select(LIST_COLUMNS, { count: "exact" });

  if (params.tag) query = query.contains("tags", [params.tag]);
  if (params.q) {
    const { phoneDigits, name } = parseOrderQuery(params.q);
    if (phoneDigits) query = query.ilike("phone_e164", `%${phoneDigits}%`);
    else if (name) query = query.ilike("name", likePattern(name));
    // Nothing searchable (too few digits, only punctuation): no matches.
    else query = query.eq("id", "00000000-0000-0000-0000-000000000000");
  }

  for (const { column, ascending } of SORTS[params.sort]) {
    query = query.order(column, { ascending });
  }
  const from = (params.page - 1) * CUSTOMERS_PER_PAGE;
  const { data, count, error } = await query
    .order("id")
    .range(from, from + CUSTOMERS_PER_PAGE - 1)
    .overrideTypes<ListRow[], { merge: false }>();
  // PostgREST answers a page past the end with 416; show it as empty.
  if (error && error.code !== "PGRST103") {
    throw new Error(`Customer list failed: ${error.code}`);
  }
  return { total: count ?? 0, rows: (data ?? []).map(toListRow) };
}

/** Every tag in use, for the filter chips and the tag suggestions. */
export async function listCustomerTags(): Promise<string[]> {
  await requireAdmin("customers");
  const { data, error } = await createSupabaseAdminClient()
    .from("customers")
    .select("tags")
    .not("tags", "eq", "{}");
  if (error) throw new Error(`Customer tags failed: ${error.code}`);
  return [...new Set(data.flatMap((c) => c.tags))].sort();
}

export type CustomerOrder = {
  id: string;
  code: string;
  placedAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  total: number;
  itemCount: number;
};

export type AdminCustomer = {
  id: string;
  name: string;
  phone: string;
  whatsapp: string | null;
  email: string | null;
  addressLine: string;
  city: string;
  district: string;
  firstOrderAt: string;
  lastOrderAt: string;
  lastDeliveredAt: string | null;
  allOrders: number;
  deliveredOrders: number;
  openOrders: number;
  spend: number;
  notes: string;
  tags: string[];
  notesChange: { at: string; by: string | null } | null;
  orders: CustomerOrder[];
};

/** A customer with their totals and every order, newest first. */
export async function getAdminCustomer(
  id: string,
): Promise<AdminCustomer | null> {
  await requireAdmin("customers");
  const db = createSupabaseAdminClient();
  const [summary, orders] = await Promise.all([
    db
      .from("customer_summaries")
      .select(
        `id, name, phone_e164, whatsapp_e164, email, address_line, city,
         district, first_order_at, last_order_at, last_delivered_at,
         all_orders, delivered_orders, open_orders, spend_lkr, notes, tags,
         notes_updated_at, admin_users (name)`,
      )
      .eq("id", id)
      .maybeSingle(),
    db
      .from("orders")
      .select(
        "id, code, created_at, status, payment_status, total_lkr, order_items (quantity)",
      )
      .eq("customer_id", id)
      .order("created_at", { ascending: false }),
  ]);
  if (summary.error) {
    throw new Error(`Customer lookup failed: ${summary.error.code}`);
  }
  if (orders.error) {
    throw new Error(`Customer orders failed: ${orders.error.code}`);
  }
  const c = summary.data;
  if (!c) return null;

  return {
    id: c.id,
    name: c.name,
    phone: c.phone_e164,
    whatsapp: c.whatsapp_e164,
    email: c.email,
    addressLine: c.address_line,
    city: c.city,
    district: c.district,
    firstOrderAt: c.first_order_at,
    lastOrderAt: c.last_order_at,
    lastDeliveredAt: c.last_delivered_at,
    allOrders: c.all_orders ?? 0,
    deliveredOrders: c.delivered_orders ?? 0,
    openOrders: c.open_orders ?? 0,
    spend: c.spend_lkr ?? 0,
    notes: c.notes ?? "",
    tags: c.tags,
    notesChange: c.notes_updated_at
      ? { at: c.notes_updated_at, by: c.admin_users?.name ?? null }
      : null,
    orders: orders.data.map((o) => ({
      id: o.id,
      code: o.code,
      placedAt: o.created_at,
      status: o.status,
      paymentStatus: o.payment_status,
      total: o.total_lkr,
      itemCount: o.order_items.reduce((sum, i) => sum + i.quantity, 0),
    })),
  };
}

export type TopCustomer = {
  id: string;
  name: string;
  orders: number;
  spend: number;
};

/** The dashboard's top 5 by delivered spend: this month and all time. */
export async function getTopCustomers(): Promise<{
  month: TopCustomer[];
  allTime: TopCustomer[];
}> {
  await requireAdmin("customers");
  const db = createSupabaseAdminClient();
  const [month, allTime] = await Promise.all([
    db.rpc("top_customers", { p_since: startOfMonthColombo(), p_limit: 5 }),
    db.rpc("top_customers", { p_limit: 5 }),
  ]);
  const failed = month.error ?? allTime.error;
  if (failed) throw new Error(`Top customers failed: ${failed.code}`);

  const rows = (data: typeof month.data) =>
    (data ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      orders: c.orders,
      spend: c.spend_lkr,
    }));
  return { month: rows(month.data), allTime: rows(allTime.data) };
}

/** Every customer, best first, for the CSV export. */
export async function listCustomersForExport() {
  await requireAdmin("customers");
  const { data, error } = await createSupabaseAdminClient()
    .from("customer_summaries")
    .select(
      `name, phone_e164, whatsapp_e164, email, city, district, tags,
       delivered_orders, spend_lkr, all_orders, first_order_at, last_order_at`,
    )
    .order("spend_lkr", { ascending: false })
    .order("last_order_at", { ascending: false })
    .limit(50_000);
  if (error) throw new Error(`Customer export failed: ${error.code}`);
  return data;
}
