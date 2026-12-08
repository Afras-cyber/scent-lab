"use client";

import {
  BadgePercent,
  Contact,
  Image,
  LayoutDashboard,
  Layers,
  Package,
  PanelTop,
  Settings,
  ShoppingBag,
  Star,
  Truck,
  Users,
} from "lucide-react";
import Link from "next/link";

import { adminConfig } from "@/config";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

export const navIcons = {
  dashboard: LayoutDashboard,
  orders: ShoppingBag,
  reviews: Star,
  products: Package,
  collections: Layers,
  banners: Image,
  offers: BadgePercent,
  menus: PanelTop,
  delivery: Truck,
  settings: Settings,
  staff: Users,
  customers: Contact,
} as const;

type ConfigGroup = (typeof adminConfig.navGroups)[number];
export type NavItem = ConfigGroup["items"][number];
/** A menu group after filtering by role. */
export type NavGroup = { label: string; items: NavItem[] };
/** Pending orders and reviews, shown as badges. */
export type NavCounts = { orders: number; reviews: number };

export function isActivePath(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

/** The badge count for a menu item, with its screen reader text. */
export function navBadge(item: NavItem, counts: NavCounts) {
  if (item.icon === "orders" && counts.orders > 0) {
    return {
      count: counts.orders,
      label: fillMessage(adminConfig.newOrders, { count: counts.orders }),
    };
  }
  if (item.icon === "reviews" && counts.reviews > 0) {
    return {
      count: counts.reviews,
      label: fillMessage(adminConfig.newReviews, { count: counts.reviews }),
    };
  }
  return null;
}

export function CountBubble({
  count,
  label,
  className,
}: {
  count: number;
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-xs font-bold text-white tabular-nums dark:text-brand-deep",
        className,
      )}
    >
      <span aria-hidden>{count > 99 ? "99+" : count}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

/**
 * The grouped menu, on the dark sidebar and in the phone drawer. Collapsed,
 * it shows icons only, with the labels as tooltips.
 */
export function NavGroups({
  groups,
  counts,
  pathname,
  collapsed = false,
  onNavigate,
}: {
  groups: NavGroup[];
  counts: NavCounts;
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label={adminConfig.title} className="flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          {collapsed ? (
            <span aria-hidden className="mx-auto mb-1 h-px w-8 bg-white/15" />
          ) : (
            <span className="px-4 pb-0.5 text-[11px] font-semibold tracking-[0.18em] text-brand-foreground/50 uppercase">
              {group.label}
            </span>
          )}
          <ul className="flex flex-col gap-1">
            {group.items.map((item) => {
              const Icon = navIcons[item.icon];
              const active = isActivePath(pathname, item.href);
              const badge = navBadge(item, counts);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "relative flex h-11 items-center gap-3 rounded-2xl text-sm transition-colors",
                      collapsed ? "justify-center" : "px-4",
                      active
                        ? "bg-gold font-semibold text-brand-deep"
                        : "text-brand-foreground/85 hover:bg-white/10 hover:text-brand-foreground",
                    )}
                  >
                    <Icon className="size-5 shrink-0" aria-hidden />
                    <span className={cn(collapsed && "sr-only")}>
                      {item.label}
                    </span>
                    {badge && (
                      <CountBubble
                        {...badge}
                        className={
                          collapsed ? "absolute top-1 right-1.5" : "ml-auto"
                        }
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
