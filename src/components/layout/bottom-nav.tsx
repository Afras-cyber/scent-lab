"use client";

import {
  Box,
  House,
  MessageCircle,
  ShoppingCart,
  Store,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { CartCountBadge } from "@/components/cart/cart-button";
import { navigationConfig } from "@/config";
import { useCartDrawerStore } from "@/features/cart/drawer-store";
import { useCartCount } from "@/features/cart/store";
import { cn } from "@/lib/utils";

const icons: Record<
  (typeof navigationConfig.bottomNav)[number]["icon"],
  LucideIcon
> = {
  home: House,
  shop: Store,
  cart: ShoppingCart,
  whatsapp: MessageCircle,
  track: Box,
};

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Mobile-only tab bar. Cart opens the cart drawer; WhatsApp opens a wa.me chat. */
export function BottomNav({ whatsappHref }: { whatsappHref: string }) {
  // usePathname suspends on routes with params unknown at build time (e.g.
  // /order-success/[code]); until then the bar renders with no active tab.
  return (
    <Suspense
      fallback={<BottomNavBar whatsappHref={whatsappHref} pathname={null} />}
    >
      <ActiveBottomNav whatsappHref={whatsappHref} />
    </Suspense>
  );
}

function ActiveBottomNav({ whatsappHref }: { whatsappHref: string }) {
  return <BottomNavBar whatsappHref={whatsappHref} pathname={usePathname()} />;
}

function BottomNavBar({
  whatsappHref,
  pathname,
}: {
  whatsappHref: string;
  pathname: string | null;
}) {
  const cartCount = useCartCount();
  const openCart = useCartDrawerStore((s) => s.setOpen);
  const itemClass =
    "flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium";

  return (
    <nav
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="flex h-16">
        {navigationConfig.bottomNav.map((item) => {
          const Icon = icons[item.icon];
          if (item.icon === "cart") {
            return (
              <li key={item.label} className="flex flex-1">
                <button
                  type="button"
                  onClick={() => openCart(true)}
                  aria-haspopup="dialog"
                  className={cn(itemClass, "text-muted-foreground")}
                >
                  <span className="relative">
                    <Icon className="size-[22px]" aria-hidden />
                    <CartCountBadge count={cartCount} className="-right-2.5" />
                  </span>
                  {item.label}
                  {cartCount > 0 && (
                    <span className="sr-only"> ({cartCount} items)</span>
                  )}
                </button>
              </li>
            );
          }
          if (!("href" in item) || !item.href) {
            return (
              <li key={item.label} className="flex flex-1">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(itemClass, "text-whatsapp")}
                >
                  <Icon className="size-[22px]" aria-hidden />
                  {item.label}
                </a>
              </li>
            );
          }
          const active = pathname !== null && isActive(pathname, item.href);
          return (
            <li key={item.label} className="flex flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  itemClass,
                  active ? "text-heading" : "text-muted-foreground",
                )}
              >
                <Icon
                  className={cn("size-[22px]", active && "text-gold")}
                  aria-hidden
                />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
