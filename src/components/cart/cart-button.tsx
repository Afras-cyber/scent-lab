"use client";

import { ShoppingCart } from "lucide-react";

import { useCartDrawerStore } from "@/features/cart/drawer-store";
import { useCartCount } from "@/features/cart/store";
import { cn } from "@/lib/utils";

/** Item count bubble on a cart icon; hidden when the cart is empty. */
export function CartCountBadge({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  if (count === 0) return null;
  return (
    <span
      className={cn(
        "absolute -top-1 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] leading-none font-bold text-brand-deep",
        className,
      )}
      aria-hidden
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/** Header "My Cart" button: opens the cart drawer. */
export function CartButton() {
  const count = useCartCount();
  const openDrawer = useCartDrawerStore((s) => s.setOpen);

  return (
    <button
      type="button"
      onClick={() => openDrawer(true)}
      aria-haspopup="dialog"
      className="group inline-flex items-center gap-3"
    >
      <span className="relative inline-flex size-11 items-center justify-center rounded-full transition-colors group-hover:bg-white/10 lg:size-12 lg:bg-white/10 lg:group-hover:bg-white/20">
        <ShoppingCart className="size-6 lg:size-5" aria-hidden />
        <CartCountBadge count={count} />
      </span>
      <span className="sr-only text-sm lg:not-sr-only lg:text-xs xl:text-[13px]">
        My Cart
        {count > 0 && <span className="sr-only"> ({count} items)</span>}
      </span>
    </button>
  );
}
