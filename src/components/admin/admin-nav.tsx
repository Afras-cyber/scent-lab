"use client";

import {
  CircleUser,
  Image,
  LayoutDashboard,
  Layers,
  Package,
  Settings,
  ShoppingBag,
  Star,
  Truck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { adminConfig } from "@/config";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const icons = {
  dashboard: LayoutDashboard,
  orders: ShoppingBag,
  reviews: Star,
  products: Package,
  collections: Layers,
  banners: Image,
  delivery: Truck,
  settings: Settings,
  staff: Users,
  account: CircleUser,
} as const;

type NavItem = (typeof adminConfig.nav)[number];

/**
 * Sidebar links on desktop, a scrolling row on mobile. Orders shows the
 * number of new orders.
 */
export function AdminNav({
  items,
  newOrders = 0,
}: {
  items: readonly NavItem[];
  newOrders?: number;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin">
      <ul className="flex gap-1 overflow-x-auto max-lg:-mx-4 max-lg:px-4 max-lg:pb-3 lg:flex-col">
        {items.map((item) => {
          const Icon = icons[item.icon];
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
          const soon = "soon" in item && item.soon;
          const badge = item.icon === "orders" ? newOrders : 0;
          const body = (
            <>
              <Icon className="size-4 shrink-0" aria-hidden />
              {item.label}
              {badge > 0 && (
                <span
                  className={cn(
                    "ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums",
                    active
                      ? "bg-brand-deep text-gold"
                      : "bg-gold text-brand-deep",
                  )}
                >
                  <span aria-hidden>{badge > 99 ? "99+" : badge}</span>
                  <span className="sr-only">
                    {fillMessage(adminConfig.newOrders, { count: badge })}
                  </span>
                </span>
              )}
              {soon && (
                <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10px] tracking-wide uppercase max-lg:hidden">
                  {adminConfig.soon}
                </span>
              )}
            </>
          );
          const base =
            "flex items-center gap-2.5 rounded-full px-4 py-2 text-sm whitespace-nowrap";
          return (
            <li key={item.href} className="shrink-0">
              {soon ? (
                <span
                  aria-disabled
                  className={cn(base, "text-brand-foreground/40")}
                >
                  {body}
                </span>
              ) : (
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    base,
                    active
                      ? "bg-gold font-semibold text-brand-deep"
                      : "text-brand-foreground/80 hover:bg-white/10 hover:text-brand-foreground",
                  )}
                >
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
