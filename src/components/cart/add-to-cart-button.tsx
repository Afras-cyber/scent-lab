"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CircleCheck, ShoppingCart } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { productConfig } from "@/config";
import { prefetchProduct } from "@/features/catalog/hooks";
import { useQuickViewStore } from "@/features/catalog/quick-view-store";
import { openCart, useAddToCart, useCartQuantity } from "@/features/cart/hooks";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

/**
 * Product card "Add to Cart". One size: adds it and opens the cart drawer.
 * Several sizes: opens the quick view to pick one. A plain link to the
 * product page before hydration, or when opened in a new tab.
 *
 * Once any size is in the cart it reads "In Cart (n)": one size opens the
 * cart drawer, several sizes open the quick view to add another.
 */
export function AddToCartButton({
  slug,
  name,
  href,
  variantId,
  variantIds,
  multiVariant,
  className,
}: {
  slug: string;
  name: string;
  href: string;
  variantId: string;
  variantIds: readonly string[];
  multiVariant: boolean;
  className?: string;
}) {
  const queryClient = useQueryClient();
  const openQuickView = useQuickViewStore((s) => s.openQuickView);
  const addToCart = useAddToCart();
  const inCart = useCartQuantity(variantIds);
  const prefetch = multiVariant
    ? () => void prefetchProduct(queryClient, slug)
    : undefined;

  return (
    <Button
      asChild
      variant={inCart > 0 ? "outline" : "default"}
      className={cn(
        inCart > 0 && "border-heading bg-card text-heading",
        className,
      )}
    >
      <Link
        href={href}
        prefetch={false}
        aria-label={
          inCart > 0
            ? `${name} is in your cart. ${multiVariant ? "Choose a size" : "View cart"}`
            : multiVariant
              ? `Choose a size of ${name}`
              : `Add ${name} to cart`
        }
        aria-haspopup="dialog"
        onPointerEnter={prefetch}
        onFocus={prefetch}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          if (multiVariant) openQuickView(slug);
          else if (inCart > 0) openCart();
          else addToCart(variantId);
        }}
      >
        {inCart > 0 ? (
          <>
            <CircleCheck aria-hidden />
            {fillMessage(productConfig.buyBox.inCart, { count: inCart })}
          </>
        ) : (
          <>
            <ShoppingCart aria-hidden />
            Add to Cart
          </>
        )}
      </Link>
    </Button>
  );
}
