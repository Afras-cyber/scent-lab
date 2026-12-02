import { Banknote, CalendarDays, ShoppingBag, Star } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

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
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-[20px] bg-muted" />
        ))}
      </div>
    </div>
  );
}

// Reads the session and live counts, so it streams in.
async function Dashboard() {
  const admin = await requireAdmin();
  const stats = await getDashboardStats();

  const cards = [
    {
      label: copy.stats.pendingOrders,
      value: stats.pendingOrders,
      icon: ShoppingBag,
      href: "/admin/orders?status=pending",
    },
    {
      label: copy.stats.awaitingPayment,
      value: stats.awaitingPayment,
      icon: Banknote,
      href: "/admin/orders?payment=awaiting_verification",
    },
    {
      label: copy.stats.ordersToday,
      value: stats.ordersToday,
      icon: CalendarDays,
      href: "/admin/orders",
    },
    ...(canAccess(admin.role, "reviews")
      ? [
          {
            label: copy.stats.pendingReviews,
            value: stats.pendingReviews,
            icon: Star,
            href: "/admin/reviews",
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold lg:text-4xl">
          {fillMessage(copy.greeting, {
            name: admin.name.split(" ")[0] ?? admin.name,
          })}
        </h1>
        <p className="text-muted-foreground">{copy.text}</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, href }) => {
          const body = (
            <>
              <span className="inline-flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="flex flex-col gap-1">
                <span className="text-3xl font-bold text-heading">{value}</span>
                <span className="text-sm text-muted-foreground">{label}</span>
              </div>
            </>
          );
          const card =
            "flex h-full flex-col gap-4 rounded-[20px] border bg-card p-5";
          return (
            <li key={label}>
              {href ? (
                <Link
                  href={href}
                  className={`${card} transition-colors hover:border-gold/60`}
                >
                  {body}
                </Link>
              ) : (
                <div className={card}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
