import "server-only";

import type { DeliveryMethod } from "@/config";
import { availableDocuments } from "@/features/invoices/queries";
import { requireAdmin } from "@/lib/auth/guards";
import { documentUrl } from "@/lib/invoice-token";
import { likePattern } from "@/lib/like-pattern";
import { normalizeOrderCode } from "@/lib/order-code";
import { reviewLinkUrl } from "@/lib/review-link-token";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import { parseOrderQuery } from "./quick-search";
import type { OrderListParams } from "./schemas";
import { isReviewable, ORDER_STATUSES, type OrderStatus } from "./status";

export const ORDERS_PER_PAGE = 20;

export type OrderListRow = {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  city: string;
  district: string;
  paymentMethod: "cod" | "bank_transfer";
  deliveryMethod: DeliveryMethod;
  paymentStatus: "unpaid" | "awaiting_verification" | "paid" | "refunded";
  status: OrderStatus;
  total: number;
  itemCount: number;
  placedAt: string;
};

/**
 * One page of orders, newest first. `q` finds orders whose number or phone
 * contains it (`12`, `ayd 104`, `0771`) or part of a name. Live.
 */
export async function listOrders(
  params: OrderListParams,
): Promise<{ rows: OrderListRow[]; total: number }> {
  await requireAdmin("orders");
  let query = createSupabaseAdminClient()
    .from("orders")
    .select(
      `id, code, customer_name, phone_e164, city, district, payment_method,
       delivery_method, payment_status, status, total_lkr, created_at,
       order_items (quantity)`,
      { count: "exact" },
    );

  if (params.status) query = query.eq("status", params.status);
  if (params.payment) {
    query = query.eq("payment_status", params.payment);
    // Like the dashboard: closed orders need no payment check.
    if (!params.status)
      query = query.not("status", "in", "(cancelled,returned)");
  }
  if (params.q) {
    // Same matching as the search popup: part of the number or phone
    // (digits only, so safe inside `or`), or part of the name.
    const { codeDigits, phoneDigits, name } = parseOrderQuery(params.q);
    const numbers = [
      codeDigits && `code.ilike.%${codeDigits}%`,
      phoneDigits && `phone_e164.ilike.%${phoneDigits}%`,
    ].filter(Boolean);
    if (numbers.length) query = query.or(numbers.join(","));
    else if (name) query = query.ilike("customer_name", likePattern(name));
    // Nothing searchable (only punctuation): no matches.
    else query = query.eq("id", "00000000-0000-0000-0000-000000000000");
  }

  const from = (params.page - 1) * ORDERS_PER_PAGE;
  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(from, from + ORDERS_PER_PAGE - 1);
  // PostgREST answers a page past the end with 416; show it as empty.
  if (error && error.code !== "PGRST103") {
    throw new Error(`Order list failed: ${error.code}`);
  }

  return {
    total: count ?? 0,
    rows: (data ?? []).map((o) => ({
      id: o.id,
      code: o.code,
      customerName: o.customer_name,
      phone: o.phone_e164,
      city: o.city,
      district: o.district,
      paymentMethod: o.payment_method,
      deliveryMethod: o.delivery_method,
      paymentStatus: o.payment_status,
      status: o.status,
      total: o.total_lkr,
      itemCount: o.order_items.reduce((sum, i) => sum + i.quantity, 0),
      placedAt: o.created_at,
    })),
  };
}

export type QuickSearchRow = {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  status: OrderStatus;
  placedAt: string;
};

const QUICK_SEARCH_LIMIT = 8;

/**
 * The order search popup: up to 8 orders whose number, phone or name
 * contains the query, an exact order number first, then newest. Live.
 */
export async function quickSearchOrders(q: string): Promise<QuickSearchRow[]> {
  await requireAdmin("orders");
  const { codeDigits, phoneDigits, name } = parseOrderQuery(q);
  const db = createSupabaseAdminClient();
  const columns = "id, code, customer_name, phone_e164, status, created_at";
  const recent = { ascending: false } as const;

  // Digits only, so they are safe inside the `or` filter.
  const numbers = [
    codeDigits && `code.ilike.%${codeDigits}%`,
    phoneDigits && `phone_e164.ilike.%${phoneDigits}%`,
  ].filter(Boolean);
  const [byNumber, byName] = await Promise.all([
    numbers.length
      ? db
          .from("orders")
          .select(columns)
          .or(numbers.join(","))
          .order("created_at", recent)
          .limit(QUICK_SEARCH_LIMIT)
      : null,
    name
      ? db
          .from("orders")
          .select(columns)
          .ilike("customer_name", likePattern(name))
          .order("created_at", recent)
          .limit(QUICK_SEARCH_LIMIT)
      : null,
  ]);
  const failed = [byNumber, byName].find((r) => r?.error);
  if (failed?.error)
    throw new Error(`Order search failed: ${failed.error.code}`);

  const exact = codeDigits && normalizeOrderCode(codeDigits);
  const seen = new Set<string>();
  return [...(byNumber?.data ?? []), ...(byName?.data ?? [])]
    .filter((o) => !seen.has(o.id) && seen.add(o.id))
    .sort(
      (a, b) =>
        Number(b.code === exact) - Number(a.code === exact) ||
        b.created_at.localeCompare(a.created_at),
    )
    .slice(0, QUICK_SEARCH_LIMIT)
    .map((o) => ({
      id: o.id,
      code: o.code,
      customerName: o.customer_name,
      phone: o.phone_e164,
      status: o.status,
      placedAt: o.created_at,
    }));
}

export type OrderCounts = Record<OrderStatus, number> & {
  all: number;
  awaitingPayment: number;
};

/** Counts for the status tabs and the bank transfer filter. */
export async function getOrderCounts(): Promise<OrderCounts> {
  await requireAdmin("orders");
  const db = createSupabaseAdminClient();
  const head = { count: "exact", head: true } as const;

  const [all, awaiting, ...byStatus] = await Promise.all([
    db.from("orders").select("id", head),
    db
      .from("orders")
      .select("id", head)
      .eq("payment_status", "awaiting_verification")
      .not("status", "in", "(cancelled,returned)"),
    ...ORDER_STATUSES.map((status) =>
      db.from("orders").select("id", head).eq("status", status),
    ),
  ]);
  const failed = [all, awaiting, ...byStatus].find((r) => r.error);
  if (failed?.error)
    throw new Error(`Order counts failed: ${failed.error.code}`);

  return {
    all: all.count ?? 0,
    awaitingPayment: awaiting.count ?? 0,
    ...(Object.fromEntries(
      ORDER_STATUSES.map((status, i) => [status, byStatus[i]?.count ?? 0]),
    ) as Record<OrderStatus, number>),
  };
}

/** An order placed since the panel last looked, for the new-order alerts. */
export type OrderAlertRow = {
  id: string;
  code: string;
  customerName: string;
  city: string;
  paymentMethod: "cod" | "bank_transfer";
  deliveryMethod: DeliveryMethod;
  total: number;
  placedAt: string;
};

export type OrderAlerts = {
  /** New (pending) orders, for the badge on Orders in the admin menu. */
  pending: number;
  /** When the newest order was placed: the cursor for the next look. */
  latestAt: string | null;
  /** Orders placed after `since`, oldest first (none without `since`). */
  orders: OrderAlertRow[];
};

const ALERT_LIMIT = 10;

/**
 * The menu badge and the orders placed after `since`. Without `since` it
 * only sets the starting point, so orders already there never alert. Live;
 * no phone or address.
 */
export async function getOrderAlerts(
  since: string | null,
): Promise<OrderAlerts> {
  await requireAdmin("orders");
  const db = createSupabaseAdminClient();
  const [pending, latest, placed] = await Promise.all([
    db
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    db
      .from("orders")
      .select("created_at")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    since
      ? db
          .from("orders")
          .select(
            "id, code, customer_name, city, payment_method, delivery_method, total_lkr, created_at",
          )
          .gt("created_at", since)
          .order("created_at", { ascending: true })
          .limit(ALERT_LIMIT)
      : null,
  ]);
  const failed = [pending, latest, placed].find((r) => r?.error);
  if (failed?.error)
    throw new Error(`Order alerts failed: ${failed.error.code}`);

  return {
    pending: pending.count ?? 0,
    latestAt: latest.data?.created_at ?? since,
    orders: (placed?.data ?? []).map((o) => ({
      id: o.id,
      code: o.code,
      customerName: o.customer_name,
      city: o.city,
      paymentMethod: o.payment_method,
      deliveryMethod: o.delivery_method,
      total: o.total_lkr,
      placedAt: o.created_at,
    })),
  };
}

/** Everything the order page shows, or null. Staff see the full address and phone. */
export async function getAdminOrder(code: string) {
  await requireAdmin("orders");
  const { data, error } = await createSupabaseAdminClient()
    .from("orders")
    .select(
      `id, code, customer_id, customer_name, phone_e164, whatsapp_e164, email, address_line, city,
       district, notes, payment_method, payment_slip_path, delivery_method, payment_status, status, subtotal_lkr, delivery_fee_lkr, handling_fee_lkr, total_lkr,
       created_at, updated_at, review_requested_at,
       requested_by:admin_users!orders_review_requested_by_fkey (name),
       reviews (id),
       order_items (id, product_name, variant_label, sku, quantity, unit_price_lkr, line_total_lkr),
       order_events (id, status, note, created_at, admin_users (name)),
       payments (id, method, amount_lkr, reference, received_at, admin_users (name))`,
    )
    .eq("code", code)
    .order("product_name", { referencedTable: "order_items" })
    .order("created_at", { referencedTable: "order_events" })
    .order("received_at", { referencedTable: "payments" })
    .maybeSingle();
  if (error) throw new Error(`Order lookup failed: ${error.code}`);
  if (!data) return null;

  const paid = data.payments.reduce((sum, p) => sum + p.amount_lkr, 0);
  const docs = availableDocuments(data);

  return {
    id: data.id,
    code: data.code,
    status: data.status,
    paymentStatus: data.payment_status,
    paymentMethod: data.payment_method,
    deliveryMethod: data.delivery_method,
    /** The bank slip uploaded at checkout (served by the payment-slip route). */
    slip: !data.payment_slip_path
      ? null
      : data.payment_slip_path.endsWith(".pdf")
        ? ("pdf" as const)
        : ("image" as const),
    placedAt: data.created_at,
    customer: {
      /** The customer record (by phone), for the Customers page link. */
      id: data.customer_id,
      name: data.customer_name,
      phone: data.phone_e164,
      /** Stored only when it differs from the phone. */
      whatsapp: data.whatsapp_e164 ?? data.phone_e164,
      email: data.email,
      address: data.address_line,
      city: data.city,
      district: data.district,
    },
    notes: data.notes,
    items: data.order_items.map((i) => ({
      id: i.id,
      name: i.product_name,
      label: i.variant_label,
      sku: i.sku,
      quantity: i.quantity,
      unitPrice: i.unit_price_lkr,
      // Generated column; never null for a stored row.
      lineTotal: i.line_total_lkr ?? i.unit_price_lkr * i.quantity,
    })),
    subtotal: data.subtotal_lkr,
    deliveryFee: data.delivery_fee_lkr,
    handlingFee: data.handling_fee_lkr,
    total: data.total_lkr,
    paid,
    balance: Math.max(0, data.total_lkr - paid),
    events: data.order_events.map((e) => ({
      id: e.id,
      status: e.status,
      note: e.note,
      at: e.created_at,
      by: e.admin_users?.name ?? null,
    })),
    payments: data.payments.map((p) => ({
      id: p.id,
      method: p.method,
      amount: p.amount_lkr,
      reference: p.reference,
      at: p.received_at,
      by: p.admin_users?.name ?? null,
    })),
    // Fresh 14-day links on every page load, for the WhatsApp messages.
    documents: {
      invoice: docs.invoice ? documentUrl(data.id, "invoice") : null,
      receipt: docs.receipt ? documentUrl(data.id, "receipt") : null,
    },
    // The "Ask for review" banner, from dispatch onwards: a fresh 30-day
    // review page link, when staff last sent it, and whether a review came in.
    review: isReviewable(data.status)
      ? {
          link: reviewLinkUrl(data.id),
          requestedAt: data.review_requested_at,
          requestedBy: data.requested_by?.name ?? null,
          received: data.reviews.length > 0,
        }
      : null,
  };
}

export type AdminOrder = NonNullable<Awaited<ReturnType<typeof getAdminOrder>>>;
