import { ExternalLink, LogOut } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { adminConfig, siteConfig } from "@/config";
import { logout } from "@/features/admin-auth/actions";
import { getNewOrderCount } from "@/features/orders/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";
import { canAccess } from "@/lib/auth/permissions";

import { AdminNav } from "./admin-nav";

/**
 * Staff area frame: dark green sidebar (top bar on mobile) and the page.
 * Reads the session, so it renders behind the layout's Suspense boundary.
 */
export async function AdminShell({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const items = adminConfig.nav.filter(
    (item) => !("area" in item) || canAccess(admin.role, item.area),
  );
  // Refreshed with the page (order pages refresh every 30 seconds).
  const newOrders = canAccess(admin.role, "orders")
    ? await getNewOrderCount()
    : 0;

  return (
    <div className="flex min-h-dvh flex-1 flex-col lg:flex-row">
      <aside className="flex flex-col gap-4 bg-brand-gradient px-4 pt-4 text-brand-foreground lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:gap-8 lg:px-4 lg:py-6 print:hidden">
        <div className="flex items-center justify-between gap-3 lg:px-4">
          <Link
            href="/admin"
            className="flex items-center gap-2.5 text-xl font-bold uppercase"
            style={{ letterSpacing: siteConfig.brand.logoLetterSpacing }}
          >
            {siteConfig.brand.logoText}
            <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] tracking-[0.12em] text-brand-deep">
              {adminConfig.title}
            </span>
          </Link>
          <form action={logout} className="lg:hidden">
            <button
              type="submit"
              aria-label={adminConfig.signOut}
              className="inline-flex size-10 items-center justify-center rounded-full hover:bg-white/10"
            >
              <LogOut className="size-4" aria-hidden />
            </button>
          </form>
        </div>

        <AdminNav items={items} newOrders={newOrders} />

        <div className="mt-auto flex flex-col gap-3 border-t border-white/10 px-4 pt-4 max-lg:hidden">
          <div className="flex flex-col">
            <span className="text-sm font-semibold">{admin.name}</span>
            <span className="text-xs text-brand-foreground/60">
              {adminConfig.roles[admin.role]} · {admin.email}
            </span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <form action={logout}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 text-brand-foreground/80 hover:text-brand-foreground"
              >
                <LogOut className="size-4" aria-hidden />
                {adminConfig.signOut}
              </button>
            </form>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 text-brand-foreground/80 hover:text-brand-foreground"
            >
              <ExternalLink className="size-4" aria-hidden />
              {adminConfig.viewStore}
            </Link>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 bg-background px-4 py-6 sm:px-6 lg:px-10 lg:py-10 print:bg-white print:p-0">
        {children}
      </main>
    </div>
  );
}

export function AdminShellSkeleton() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col lg:flex-row">
      <div className="h-28 bg-brand-gradient lg:h-dvh lg:w-64" />
      <div className="flex-1 bg-background p-6 lg:p-10">
        <div className="h-10 w-64 animate-pulse rounded-full bg-muted" />
      </div>
    </div>
  );
}
