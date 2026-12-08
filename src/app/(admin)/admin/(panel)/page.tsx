import {
  ArrowRight,
  Banknote,
  CalendarDays,
  Eye,
  ShoppingBag,
  Star,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { ConfirmOrderButton } from "@/components/admin/dashboard/confirm-order-button";
import { DashboardOrderRow } from "@/components/admin/dashboard/dashboard-order-row";
import { TopCustomers } from "@/components/admin/dashboard/top-customers";
import { OrderSearchTrigger } from "@/components/admin/order-search";
import { AutoRefresh } from "@/components/admin/orders/auto-refresh";
import { OrderStatusBadge } from "@/components/admin/orders/order-badges";
import { PaymentSlipDialog } from "@/components/admin/orders/payment-slip-dialog";
import { PageHeader } from "@/components/admin/page-header";
import { StatCard, type StatCardProps } from "@/components/admin/stat-card";
import { StatusPill } from "@/components/admin/status-pill";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import {
  colomboHour,
  getDashboardLists,
  getDashboardStats,
  getTodaySummary,
  type DashboardOrder,
  type TodaySummary,
} from "@/features/admin/dashboard";
import { getTopCustomers } from "@/features/customers/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";
import { canAccess } from "@/lib/auth/permissions";
import { formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.dashboard;

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
      {/* Live counts and lists, like the order pages. */}
      <AutoRefresh />
    </Suspense>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <div className="h-10 w-64 animate-pulse rounded-full bg-muted" />
      <div className="h-14 max-w-3xl animate-pulse rounded-[20px] bg-muted" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-48 animate-pulse rounded-[20px] bg-muted" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-[20px] bg-muted" />
    </div>
  );
}

function greeting(name: string): string {
  const hour = colomboHour();
  const text =
    hour < 12
      ? copy.greetings.morning
      : hour < 17
        ? copy.greetings.afternoon
        : copy.greetings.evening;
  return fillMessage(text, { name: name.split(" ")[0] ?? name });
}

// Reads the session and live data, so it streams in.
async function Dashboard() {
  const admin = await requireAdmin();
  const withOrders = canAccess(admin.role, "orders");
  const [stats, lists, today, top] = await Promise.all([
    getDashboardStats(),
    withOrders ? getDashboardLists() : null,
    withOrders ? getTodaySummary() : null,
    canAccess(admin.role, "customers") ? getTopCustomers() : null,
  ]);

  const cards: StatCardProps[] = [
    {
      label: copy.stats.pendingOrders,
      action: copy.actions.pendingOrders,
      value: stats.pendingOrders,
      icon: ShoppingBag,
      tone: "amber",
      href: "/admin/orders?status=pending",
    },
    {
      label: copy.stats.awaitingPayment,
      action: copy.actions.awaitingPayment,
      value: stats.awaitingPayment,
      icon: Banknote,
      tone: "blue",
      href: "/admin/orders?payment=awaiting_verification",
    },
    {
      label: copy.stats.ordersToday,
      action: copy.actions.ordersToday,
      value: stats.ordersToday,
      icon: CalendarDays,
      tone: "olive",
      href: "/admin/orders",
    },
    ...(canAccess(admin.role, "reviews")
      ? [
          {
            label: copy.stats.pendingReviews,
            action: copy.actions.pendingReviews,
            value: stats.pendingReviews,
            icon: Star,
            tone: "violet" as const,
            href: "/admin/reviews",
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader title={greeting(admin.name)} text={copy.text} />
      <OrderSearchTrigger
        variant="light"
        placeholder={adminConfig.search.pagePlaceholder}
        className="max-w-3xl"
      />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {cards.map((card) => (
          <li key={card.label}>
            <StatCard {...card} />
          </li>
        ))}
      </ul>
      {lists && today && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <OrderLists {...lists} />
          <div className="flex flex-col gap-6">
            <TodayPanel today={today} ordersToday={stats.ordersToday} />
            {top && <TopCustomers {...top} />}
          </div>
        </div>
      )}
    </div>
  );
}

const card = "rounded-[20px] border bg-card p-4 lg:p-6";
const cardTitle = "text-lg font-semibold lg:text-xl";

function OrderLists({
  attention,
  recent,
}: {
  attention: DashboardOrder[];
  recent: DashboardOrder[];
}) {
  const t = copy.attention;
  return (
    <section className={cn(card, "flex flex-col gap-6")}>
      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-3">
          <h2 className={cardTitle}>{t.title}</h2>
          <Link
            href="/admin/orders"
            className="inline-flex shrink-0 items-center gap-1.5 font-display text-sm font-semibold text-heading hover:underline"
          >
            {t.viewAll}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        {attention.length === 0 ? (
          <p className="pt-4 text-muted-foreground">{t.empty}</p>
        ) : (
          <ul className="@container divide-y">
            {attention.map((order) => (
              <DashboardOrderRow key={order.id} order={order}>
                <AttentionActions order={order} />
              </DashboardOrderRow>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col">
        <h2 className={cardTitle}>{copy.recent.title}</h2>
        {recent.length === 0 ? (
          <p className="pt-4 text-muted-foreground">{copy.recent.empty}</p>
        ) : (
          <ul className="@container divide-y">
            {recent.map((order) => (
              <DashboardOrderRow key={order.id} order={order}>
                <OrderStatusBadge status={order.status} />
              </DashboardOrderRow>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/**
 * New orders: the slip (when there is one) and Confirm. Open orders whose
 * transfer still waits for a check: Verify opens the slip, with a link to the
 * order page, where the payment is recorded.
 */
function AttentionActions({ order }: { order: DashboardOrder }) {
  const t = copy.attention;
  if (order.status === "pending") {
    return (
      <>
        <StatusPill tone="gold">{t.newOrder}</StatusPill>
        <span className="flex items-start gap-2">
          {order.slip && (
            <PaymentSlipDialog
              orderCode={order.code}
              type={order.slip}
              orderLink={t.recordPayment}
              trigger={
                <Button
                  variant="outline"
                  aria-label={`${t.slip} · ${order.code}`}
                >
                  <Eye aria-hidden />
                  {t.slip}
                </Button>
              }
            />
          )}
          <ConfirmOrderButton orderId={order.id} />
        </span>
      </>
    );
  }
  const verify = (
    <Button className="min-w-28 font-display font-semibold">{t.verify}</Button>
  );
  return (
    <>
      <StatusPill tone="blue">{t.verifyTransfer}</StatusPill>
      {order.slip ? (
        <PaymentSlipDialog
          orderCode={order.code}
          type={order.slip}
          orderLink={t.recordPayment}
          trigger={verify}
        />
      ) : (
        <Button asChild className="min-w-28 font-display font-semibold">
          <Link href={`/admin/orders/${order.code}`}>{t.verify}</Link>
        </Button>
      )}
    </>
  );
}

function TodayPanel({
  today,
  ordersToday,
}: {
  today: TodaySummary;
  ordersToday: number;
}) {
  const t = copy.today;
  const rows: {
    label: string;
    value: string | number;
    href?: string;
    alert?: boolean;
  }[] = [
    { label: t.revenue, value: formatLKR(today.revenue) },
    { label: t.orders, value: ordersToday },
    { label: t.pendingPayments, value: formatLKR(today.pendingPayments) },
    ...(today.lowStock === null
      ? []
      : [
          {
            label: t.lowStock,
            value: today.lowStock,
            href: "/admin/products",
            alert: today.lowStock > 0,
          },
        ]),
  ];
  return (
    <section className={cn(card, "flex flex-col gap-2")}>
      <h2 className={cardTitle}>{t.title}</h2>
      <dl className="divide-y">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 py-3.5"
          >
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd
              className={cn(
                "font-display font-semibold tabular-nums",
                row.alert ? "text-destructive" : "text-heading",
              )}
            >
              {row.href ? (
                <Link href={row.href} className="hover:underline">
                  {row.value}
                </Link>
              ) : (
                row.value
              )}
            </dd>
          </div>
        ))}
      </dl>
      <Button
        asChild
        variant="outline"
        className="mt-2 font-display font-semibold"
      >
        <Link href="/admin/orders">{t.viewOrders}</Link>
      </Button>
    </section>
  );
}
