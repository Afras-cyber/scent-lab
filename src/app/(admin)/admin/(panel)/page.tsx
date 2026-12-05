import { Banknote, CalendarDays, ShoppingBag, Star } from "lucide-react";
import { Suspense } from "react";

import { OrderSearchForm } from "@/components/admin/order-search";
import { PageHeader } from "@/components/admin/page-header";
import { StatCard, type StatCardProps } from "@/components/admin/stat-card";
import { adminConfig } from "@/config";
import { getDashboardStats } from "@/features/admin/dashboard";
import { requireAdmin } from "@/lib/auth/guards";
import { canAccess } from "@/lib/auth/permissions";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.dashboard;

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <div className="h-10 w-64 animate-pulse rounded-full bg-muted" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-48 animate-pulse rounded-[20px] bg-muted" />
        ))}
      </div>
    </div>
  );
}

// Reads the session and live counts, so it streams in.
async function Dashboard() {
  const admin = await requireAdmin();
  const stats = await getDashboardStats();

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
      <PageHeader
        title={fillMessage(copy.greeting, {
          name: admin.name.split(" ")[0] ?? admin.name,
        })}
        text={copy.text}
      />
      <OrderSearchForm
        variant="light"
        scope="page"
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
    </div>
  );
}
