"use client";

import { ArrowRight, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { checkoutConfig } from "@/config";
import type { ProductType } from "@/config/schema";
import { useCartDrawerStore } from "@/features/cart/drawer-store";
import { useCart } from "@/features/cart/hooks";
import { useCartStore } from "@/features/cart/store";
import { formatLKR } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

import { CartLine } from "./cart-line";
import { FreeDeliveryBar } from "./free-delivery-bar";

const copy = checkoutConfig.drawer;

/**
 * Cart drawer (Figma "Cart drawer"): the lines, free-delivery progress and a
 * Checkout button to `/checkout`, where delivery and payment are chosen.
 * Mounted once in the storefront layout; opened from the header, the bottom
 * nav and every Add to Cart button.
 */
export function CartDrawer({
  freeDeliveryThreshold,
  freeDeliveryTypes,
}: {
  /** Server values used until `/api/cart` answers; `null` when switched off. */
  freeDeliveryThreshold: number | null;
  freeDeliveryTypes: ProductType[];
}) {
  const open = useCartDrawerStore((s) => s.open);
  const setOpen = useCartDrawerStore((s) => s.setOpen);
  const cart = useCart();

  // The cart is persisted with skipHydration: load it after the first render
  // so server and client HTML match.
  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  const threshold =
    cart.freeDeliveryThreshold !== undefined
      ? cart.freeDeliveryThreshold
      : freeDeliveryThreshold;
  const types = cart.freeDeliveryTypes ?? freeDeliveryTypes;
  const empty = cart.rows.length === 0;
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className="overflow-hidden bg-card sm:max-w-[440px]"
      >
        <div className="flex items-center gap-3 px-5 pt-6 pb-5 sm:px-6">
          <SheetTitle className="font-serif text-[26px] text-heading">
            {copy.title}
          </SheetTitle>
          {!empty && (
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
              {fillMessage(
                cart.count === 1 ? copy.itemCount.one : copy.itemCount.other,
                { count: cart.count },
              )}
            </span>
          )}
        </div>
        <SheetDescription className="sr-only">
          Your cart items. Delivery and payment are chosen at checkout.
        </SheetDescription>

        {empty ? (
          <EmptyCart onClose={close} />
        ) : (
          <>
            {threshold !== null && (
              <FreeDeliveryBar
                subtotal={cart.freeDeliverySubtotal}
                threshold={threshold}
                types={types}
              />
            )}

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {cart.isError && !cart.loaded ? (
                <div className="flex flex-col items-start gap-3 px-5 py-6 text-sm sm:px-6">
                  <p className="text-destructive">{copy.loadError}</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void cart.refetch()}
                  >
                    {copy.retry}
                  </Button>
                </div>
              ) : (
                <ul className="divide-y px-5 sm:px-6">
                  {cart.rows.map((row) => (
                    <CartLine key={row.variantId} row={row} />
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-col gap-3 border-t bg-card px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
              <dl className="flex items-baseline justify-between">
                <dt className="text-base font-bold text-heading">
                  {copy.subtotal}
                </dt>
                <dd className="text-2xl font-bold text-heading">
                  {formatLKR(cart.subtotal)}
                </dd>
              </dl>
              <p className="-mt-2 text-xs text-muted-foreground">
                {copy.deliveryAtCheckout}
              </p>

              {cart.blocked ? (
                // A line needs attention or is still loading; the line itself
                // says what to fix.
                <Button size="lg" disabled className="h-14 w-full text-base">
                  {copy.checkout.label}
                  <ArrowRight aria-hidden />
                </Button>
              ) : (
                <Button asChild size="lg" className="h-14 w-full text-base">
                  <Link href={copy.checkout.href} onClick={close}>
                    {copy.checkout.label}
                    <ArrowRight aria-hidden />
                  </Link>
                </Button>
              )}
              <button
                type="button"
                onClick={close}
                className="mx-auto w-fit text-sm font-medium text-muted-foreground underline-offset-2 hover:text-heading hover:underline"
              >
                {copy.continue}
              </button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function EmptyCart({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 pb-20 text-center">
      <span className="inline-flex size-20 items-center justify-center rounded-full bg-muted text-heading">
        <ShoppingBag className="size-8" aria-hidden />
      </span>
      <p className="font-serif text-2xl text-heading">{copy.empty.title}</p>
      <p className="text-sm text-muted-foreground">{copy.empty.text}</p>
      <Button asChild className="mt-2">
        <Link href={copy.empty.cta.href} onClick={onClose}>
          {copy.empty.cta.label}
        </Link>
      </Button>
    </div>
  );
}
