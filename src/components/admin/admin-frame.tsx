"use client";

// Before any form validates (see the file).
import "@/lib/zod-config";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { adminConfig, siteConfig } from "@/config";
import { logout } from "@/features/admin-auth/actions";
import { useAlertSettings } from "@/features/orders/alert-settings-store";
import type { OrderAlertStart } from "@/features/orders/alert-hooks";
import { useOrderSearchStore } from "@/features/orders/search-store";
import { disablePush, syncPush } from "@/features/push/client";
import type { AdminRole } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";

import {
  CountBubble,
  isActivePath,
  navBadge,
  NavGroups,
  navIcons,
  type NavCounts,
  type NavGroup,
} from "./admin-nav";
import { AlertBell } from "./alerts/alert-bell";
import { OrderAlertStack, useOrderAlertCenter } from "./alerts/order-alerts";
import {
  OrderSearchDialog,
  OrderSearchTrigger,
  useSearchShortcut,
} from "./order-search";
import { SIDEBAR_COOKIE } from "./sidebar-cookie";

type FrameUser = { name: string; email: string; role: AdminRole };

/** Square icon buttons in the sidebar's search row. */
const sidebarButton =
  "inline-flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/12 bg-white/5 transition-colors hover:bg-white/10";

/**
 * Staff area frame. Desktop: dark sidebar with groups, order search and the
 * signed-in person, collapsible to icons. Phones: dark top bar, a bottom tab
 * bar and a drawer with the full menu.
 */
export function AdminFrame({
  groups,
  counts: serverCounts,
  alerts: alertStart,
  user,
  defaultCollapsed,
  children,
}: {
  groups: NavGroup[];
  counts: NavCounts;
  /** New-order alerts' starting point; null for roles without orders. */
  alerts: OrderAlertStart | null;
  user: FrameUser;
  defaultCollapsed: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [menuOpen, setMenuOpen] = useState(false);
  const setSearchOpen = useOrderSearchStore((s) => s.setOpen);
  const openSearch = () => setSearchOpen(true);
  useSearchShortcut();
  const alerts = useOrderAlertCenter(alertStart);
  const hasOrderAlerts = alertStart !== null;
  useEffect(() => {
    if (!hasOrderAlerts) return;
    syncPush()
      .then((on) => useAlertSettings.getState().setPush(on))
      .catch(() => {});
  }, [hasOrderAlerts]);
  const counts = alertStart
    ? { ...serverCounts, orders: alerts.pending }
    : serverCounts;

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? 1 : 0}; path=/admin; max-age=31536000; samesite=lax`;
  }

  return (
    <div className="flex min-h-dvh flex-1 flex-col lg:flex-row">
      <MobileTopBar
        onMenu={() => setMenuOpen(true)}
        onSearch={openSearch}
        bell={alertStart !== null}
      />

      <aside
        className={cn(
          "sticky top-0 flex h-dvh shrink-0 flex-col gap-5 bg-brand-gradient py-5 text-brand-foreground transition-[width] duration-200 max-lg:hidden print:hidden",
          collapsed ? "w-20 px-3" : "w-64 px-3",
        )}
      >
        <div
          className={cn(
            "flex items-center gap-2",
            collapsed ? "flex-col" : "justify-between pl-3",
          )}
        >
          {!collapsed && <BrandMark />}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={
              collapsed ? adminConfig.menu.expand : adminConfig.menu.collapse
            }
            aria-expanded={!collapsed}
            className="inline-flex size-10 items-center justify-center rounded-xl bg-white/10 transition-colors hover:bg-white/15"
          >
            {collapsed ? (
              <ChevronRight className="size-5" aria-hidden />
            ) : (
              <ChevronLeft className="size-5" aria-hidden />
            )}
          </button>
        </div>

        <div className={cn("flex items-center gap-2", collapsed && "flex-col")}>
          {collapsed ? (
            <button
              type="button"
              onClick={openSearch}
              title={adminConfig.search.label}
              aria-label={adminConfig.search.label}
              className={sidebarButton}
            >
              <Search className="size-5" aria-hidden />
            </button>
          ) : (
            <OrderSearchTrigger variant="dark" className="min-w-0 flex-1" />
          )}
          {alertStart && <AlertBell className={sidebarButton} />}
        </div>

        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
          <NavGroups
            groups={groups}
            counts={counts}
            pathname={pathname}
            collapsed={collapsed}
          />
        </div>

        <UserBlock user={user} collapsed={collapsed} />
      </aside>

      <main className="min-w-0 flex-1 bg-background px-4 pt-5 pb-[calc(var(--admin-tabbar-h)+2rem)] sm:px-6 lg:px-8 lg:py-8 print:bg-white print:p-0">
        {children}
      </main>

      <BottomBar
        groups={groups}
        counts={counts}
        pathname={pathname}
        onMore={() => setMenuOpen(true)}
        onSearch={openSearch}
      />

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent
          side="left"
          showClose={false}
          className="max-w-[20rem] gap-6 bg-brand-gradient px-4 py-5 text-brand-foreground"
        >
          <SheetTitle className="sr-only">{adminConfig.title}</SheetTitle>
          <div className="flex items-center justify-between gap-3 pl-3">
            <BrandMark onNavigate={() => setMenuOpen(false)} />
            <SheetClose
              aria-label={adminConfig.menu.close}
              className="inline-flex size-11 items-center justify-center rounded-xl bg-white/10 transition-colors hover:bg-white/15"
            >
              <X className="size-5" aria-hidden />
            </SheetClose>
          </div>
          <OrderSearchTrigger
            variant="dark"
            onOpen={() => setMenuOpen(false)}
          />
          <NavGroups
            groups={groups}
            counts={counts}
            pathname={pathname}
            onNavigate={() => setMenuOpen(false)}
          />
          <UserBlock user={user} onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <OrderSearchDialog newOrders={counts.orders} />
      <OrderAlertStack
        cards={alerts.cards}
        onDismiss={alerts.dismiss}
        onDismissAll={alerts.dismissAll}
      />
    </div>
  );
}

/** The logo inside an admin link (the link carries the accessible name). */
function AdminLogo() {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- small static SVG
    <img
      src={siteConfig.brand.logo.compactDark}
      alt=""
      width={1236}
      height={344}
      className="h-7 w-auto"
    />
  );
}

function BrandMark({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      href="/admin"
      onClick={onNavigate}
      aria-label={`${siteConfig.legalName} ${adminConfig.title}`}
      className="flex items-center gap-2.5"
    >
      <AdminLogo />
      <span className="rounded-full bg-gold px-2.5 py-0.5 font-display text-[11px] tracking-[0.08em] text-brand-deep">
        {adminConfig.title}
      </span>
    </Link>
  );
}

/** Stops this device's push alerts first, so a shared computer goes quiet. */
async function signOut() {
  await disablePush().catch(() => {});
  await logout();
}

function UserBlock({
  user,
  collapsed = false,
  onNavigate,
}: {
  user: FrameUser;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const initial = user.name.trim().charAt(0).toUpperCase() || "?";
  const link =
    "inline-flex items-center gap-2 text-sm text-brand-foreground/80 transition-colors hover:text-brand-foreground";
  return (
    <div
      className={cn(
        "flex flex-col gap-4 border-t border-white/10 pt-4",
        collapsed && "items-center",
      )}
    >
      <Link
        href="/admin/account"
        onClick={onNavigate}
        title={collapsed ? adminConfig.menu.account : undefined}
        className="flex min-w-0 items-center gap-3 rounded-2xl transition-opacity hover:opacity-90"
      >
        <span
          aria-hidden
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-gold font-display text-lg font-bold text-brand-deep"
        >
          {initial}
        </span>
        <span className={cn("flex min-w-0 flex-col", collapsed && "sr-only")}>
          <span className="truncate font-semibold">{user.name}</span>
          <span className="truncate text-sm text-brand-foreground/60">
            {adminConfig.roles[user.role]} · {user.email}
          </span>
        </span>
      </Link>
      <div
        className={cn(
          "flex flex-wrap items-center gap-x-5 gap-y-3",
          collapsed && "flex-col",
        )}
      >
        <form action={signOut}>
          <button
            type="submit"
            title={collapsed ? adminConfig.signOut : undefined}
            className={link}
          >
            <LogOut className="size-4" aria-hidden />
            <span className={cn(collapsed && "sr-only")}>
              {adminConfig.signOut}
            </span>
          </button>
        </form>
        <Link
          href="/"
          target="_blank"
          title={collapsed ? adminConfig.viewStore : undefined}
          className={link}
        >
          <ExternalLink className="size-4" aria-hidden />
          <span className={cn(collapsed && "sr-only")}>
            {adminConfig.viewStore}
          </span>
        </Link>
      </div>
    </div>
  );
}

function MobileTopBar({
  onMenu,
  onSearch,
  bell,
}: {
  onMenu: () => void;
  onSearch: () => void;
  bell: boolean;
}) {
  const button =
    "inline-flex size-10 items-center justify-center rounded-xl bg-white/10 transition-colors hover:bg-white/15";
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-3 bg-brand-deep px-4 text-brand-foreground lg:hidden print:hidden">
      <button
        type="button"
        onClick={onMenu}
        aria-label={adminConfig.menu.open}
        className={button}
      >
        <Menu className="size-5" aria-hidden />
      </button>
      <Link
        href="/admin"
        aria-label={`${siteConfig.legalName} ${adminConfig.title}`}
      >
        <AdminLogo />
      </Link>
      {bell && <AlertBell className="ml-auto" />}
      <button
        type="button"
        onClick={onSearch}
        aria-label={adminConfig.search.label}
        className={cn(button, !bell && "ml-auto")}
      >
        <Search className="size-5" aria-hidden />
      </button>
    </header>
  );
}

/**
 * Phone tab bar: Home, Orders, the gold search button, Products (Reviews for
 * roles without the catalog) and More, which opens the drawer.
 */
function BottomBar({
  groups,
  counts,
  pathname,
  onMore,
  onSearch,
}: {
  groups: NavGroup[];
  counts: NavCounts;
  pathname: string;
  onMore: () => void;
  onSearch: () => void;
}) {
  const items = groups.flatMap((g) => g.items);
  const orders = items.find((i) => i.icon === "orders");
  const fourth =
    items.find((i) => i.icon === "products") ??
    items.find((i) => i.icon === "reviews");
  const tab =
    "relative flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium";

  return (
    <nav
      aria-label={adminConfig.title}
      data-admin-tabbar
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
    >
      <ul className="grid grid-cols-5">
        <li>
          <TabLink
            href="/admin"
            label={adminConfig.bottomNav.home}
            icon={LayoutDashboard}
            active={pathname === "/admin"}
            className={tab}
          />
        </li>
        <li>
          {orders && (
            <TabLink
              href={orders.href}
              label={orders.label}
              icon={navIcons.orders}
              active={isActivePath(pathname, orders.href)}
              badge={navBadge(orders, counts)}
              className={tab}
            />
          )}
        </li>
        <li className="flex justify-center">
          <button
            type="button"
            onClick={onSearch}
            aria-label={adminConfig.search.label}
            className="-mt-5 inline-flex size-14 items-center justify-center rounded-full bg-gold text-brand-deep shadow-lg ring-4 shadow-gold/30 ring-card transition-transform active:scale-95"
          >
            <Search className="size-5" aria-hidden />
          </button>
        </li>
        <li>
          {fourth && (
            <TabLink
              href={fourth.href}
              label={fourth.label}
              icon={navIcons[fourth.icon]}
              active={isActivePath(pathname, fourth.href)}
              badge={navBadge(fourth, counts)}
              className={tab}
            />
          )}
        </li>
        <li>
          <button
            type="button"
            onClick={onMore}
            className={cn(tab, "w-full text-muted-foreground")}
          >
            <Menu className="size-5" aria-hidden />
            {adminConfig.bottomNav.more}
          </button>
        </li>
      </ul>
    </nav>
  );
}

function TabLink({
  href,
  label,
  icon: Icon,
  active,
  badge,
  className,
}: {
  href: string;
  label: string;
  icon: (typeof navIcons)[keyof typeof navIcons];
  active: boolean;
  badge?: { count: number; label: string } | null;
  className: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        className,
        active ? "font-semibold text-heading" : "text-muted-foreground",
      )}
    >
      <span className="relative">
        <Icon className="size-5" aria-hidden />
        {badge && (
          <CountBubble {...badge} className="absolute -top-2 -right-3" />
        )}
      </span>
      {label}
    </Link>
  );
}
