"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import {
  CheckoutForm,
  type PlaceOrderFailure,
} from "@/components/checkout/checkout-form";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { checkoutConfig } from "@/config";
import { useCartDrawerStore } from "@/features/cart/drawer-store";
import { useCart } from "@/features/cart/hooks";
import { useCartStore } from "@/features/cart/store";
import type { CheckoutSettings } from "@/features/cart/types";
import {
  checkoutFormSchema,
  type CheckoutFormValues,
} from "@/features/checkout/schemas";
import { fillMessage } from "@/lib/whatsapp/link";

import { CartLine } from "./cart-line";
import { FreeDeliveryBar } from "./free-delivery-bar";

const copy = checkoutConfig.drawer;

/**
 * Cart drawer with quick checkout (Figma "Cart drawer — quick checkout (no
 * account)"). Mounted once in the storefront layout; opened from the header,
 * the bottom nav and every Add to Cart button.
 */
export function CartDrawer({ settings }: { settings: CheckoutSettings }) {
  const open = useCartDrawerStore((s) => s.open);
  const setOpen = useCartDrawerStore((s) => s.setOpen);
  const cart = useCart();
  const [failure, setFailure] = useState<PlaceOrderFailure | null>(null);

  // The cart is persisted with skipHydration: load it after the first render
  // so server and client HTML match.
  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  // Kept here, not in the form, so typed details survive closing the drawer.
  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    mode: "onTouched",
    defaultValues: {
      name: "",
      phone: "",
      district: "",
      city: "",
      address: "",
      notes: "",
      paymentMethod: "cod",
    },
  });

  // Live value from /api/cart once loaded; `null` means free delivery is off.
  const threshold =
    cart.freeDeliveryThreshold !== undefined
      ? cart.freeDeliveryThreshold
      : settings.freeDeliveryThreshold;
  const empty = cart.rows.length === 0;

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
          Your cart items and quick checkout. No account needed.
        </SheetDescription>

        {empty ? (
          <EmptyCart onClose={() => setOpen(false)} />
        ) : (
          <>
            {threshold !== null && (
              <FreeDeliveryBar subtotal={cart.subtotal} threshold={threshold} />
            )}
            <CheckoutForm
              form={form}
              settings={settings}
              subtotal={cart.subtotal}
              blocked={cart.blocked}
              onPlaced={() => {
                setFailure(null);
                setOpen(false);
              }}
              onFailed={(f) => {
                setFailure(f);
                // Stock or availability changed: show the live numbers.
                if (f.variantId) void cart.refetch();
              }}
            >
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
                    <CartLine
                      key={row.variantId}
                      row={row}
                      highlight={failure?.variantId === row.variantId}
                    />
                  ))}
                </ul>
              )}
            </CheckoutForm>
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
