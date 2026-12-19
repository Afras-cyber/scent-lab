import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { adminConfig } from "@/config";
import { getOrderAlerts } from "@/features/orders/admin-queries";
import { getPendingReviewCount } from "@/features/reviews/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";
import { canAccess } from "@/lib/auth/permissions";

import { AdminFrame } from "./admin-frame";
import { SIDEBAR_COOKIE } from "./sidebar-cookie";

/**
 * Staff area frame: the menu for this role, the badge counts and the
 * signed-in person. Reads the session, so it renders behind the layout's
 * Suspense boundary.
 */
export async function AdminShell({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const groups = adminConfig.navGroups
    .map((group) => ({
      label: group.label,
      items: group.items.filter(
        (item) => !("area" in item) || canAccess(admin.role, item.area),
      ),
    }))
    .filter((group) => group.items.length > 0);
  // Refreshed with the page. The order count also updates live: the frame
  // polls for new orders from `latestAt` on (see `useOrderAlerts`).
  const [alerts, reviews] = await Promise.all([
    canAccess(admin.role, "orders") ? getOrderAlerts(null) : null,
    canAccess(admin.role, "reviews") ? getPendingReviewCount() : 0,
  ]);
  const collapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === "1";

  return (
    <AdminFrame
      groups={groups}
      counts={{ orders: alerts?.pending ?? 0, reviews }}
      alerts={alerts && { pending: alerts.pending, latestAt: alerts.latestAt }}
      user={{ name: admin.name, email: admin.email, role: admin.role }}
      defaultCollapsed={collapsed}
    >
      {children}
    </AdminFrame>
  );
}

export function AdminShellSkeleton() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col lg:flex-row">
      <div className="h-14 bg-brand-deep lg:h-dvh lg:w-64 lg:bg-brand-gradient" />
      <div className="flex-1 bg-background p-4 lg:p-10">
        <div className="h-10 w-64 animate-pulse rounded-full bg-muted" />
      </div>
    </div>
  );
}
