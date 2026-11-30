"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ShoppingCart } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { prefetchProduct } from "@/features/catalog/hooks";
import { useQuickViewStore } from "@/features/catalog/quick-view-store";
import { useAddToCart } from "@/features/cart/hooks";

/**
 * Product card "Add to Cart". One size: adds it and opens the cart drawer.
 * Several sizes: opens the quick view to pick one. A plain link to the
 * product page before hydration, or when opened in a new tab.
 */
export function AddToCartButton({
  slug,
  name,
  href,
  variantId,
  multiVariant,
  className,
}: {
  slug: string;
  name: string;
  href: string;
  variantId: string;
  multiVariant: boolean;
  className?: string;
}) {
  const queryClient = useQueryClient();
  const openQuickView = useQuickViewStore((s) => s.openQuickView);
  const addToCart = useAddToCart();
  const prefetch = multiVariant
    ? () => void prefetchProduct(queryClient, slug)
    : undefined;

  return (
    <Button asChild className={className}>
      <Link
        href={href}
        prefetch={false}
        aria-label={
          multiVariant ? `Choose a size of ${name}` : `Add ${name} to cart`
        }
        aria-haspopup="dialog"
        onPointerEnter={prefetch}
        onFocus={prefetch}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          if (multiVariant) openQuickView(slug);
          else addToCart(variantId);
        }}
      >
        <ShoppingCart aria-hidden />
        Add to Cart
      </Link>
    </Button>
  );
}
