"use client";

import { ChevronRight, Loader2, Lock, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { checkoutConfig } from "@/config";
import type { DeliverySettings, DeliveryZone } from "@/features/catalog/types";
import { useCartDrawerStore } from "@/features/cart/drawer-store";
import { useCart } from "@/features/cart/hooks";
import { useCartHydrated } from "@/features/cart/store";
import type { BankDetails } from "@/features/settings/queries";

import { CheckoutForm } from "./checkout-form";

const copy = checkoutConfig.page;

/**
 * `/checkout` body: the "Cart › Details" trail and heading, then the form once
 * the saved cart has loaded, or an empty state. The cart itself lives in the
 * browser, so this part is client-rendered.
 */
export function CheckoutPage({
  zones,
  settings,
  bank,
}: {
  zones: DeliveryZone[];
  settings: DeliverySettings;
  bank: BankDetails;
}) {
  const hydrated = useCartHydrated();
  const cart = useCart();
  const openCart = useCartDrawerStore((s) => s.setOpen);
  // Set once the order is placed: the cart is cleared while the success page
  // loads, and the empty state mustn't flash in between.
  const [placed, setPlaced] = useState(false);

  return (
    <div className="flex flex-col gap-5 lg:gap-8">
      <div className="flex flex-col gap-3">
        <nav aria-label="Breadcrumb" className="text-sm">
          <ol className="flex items-center gap-1.5 text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openCart(true)}
                className="transition-colors hover:text-heading"
              >
                {copy.breadcrumb.cart}
              </button>
              <ChevronRight className="size-3.5" aria-hidden />
            </li>
            <li>
              <span aria-current="page" className="font-medium text-heading">
                {copy.breadcrumb.details}
              </span>
            </li>
          </ol>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold md:text-4xl">{copy.title}</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-secondary-foreground uppercase">
            <Lock className="size-3" aria-hidden />
            {copy.secure}
          </span>
        </div>
      </div>

      {placed ? (
        <div className="flex min-h-80 items-center justify-center rounded-[20px] bg-card shadow-sm">
          <Loader2 className="size-8 animate-spin text-gold" aria-hidden />
          <span className="sr-only">{checkoutConfig.placing}</span>
        </div>
      ) : !hydrated ? (
        <CheckoutSkeleton />
      ) : cart.rows.length === 0 ? (
        <EmptyCheckout />
      ) : (
        <CheckoutForm
          zones={zones}
          settings={settings}
          bank={bank}
          cart={cart}
          onPlaced={() => setPlaced(true)}
        />
      )}
    </div>
  );
}

export function CheckoutSkeleton() {
  return (
    <div
      className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10 xl:gap-14"
      aria-busy
    >
      <div className="flex flex-col gap-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-56 animate-pulse rounded-[20px] bg-muted" />
        ))}
      </div>
      <div className="hidden h-96 animate-pulse rounded-[20px] bg-muted lg:block" />
    </div>
  );
}

function EmptyCheckout() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 rounded-[20px] bg-card px-8 py-14 text-center shadow-sm">
      <span className="inline-flex size-20 items-center justify-center rounded-full bg-muted text-heading">
        <ShoppingBag className="size-8" aria-hidden />
      </span>
      <h2 className="font-serif text-2xl text-heading">{copy.empty.title}</h2>
      <p className="text-sm text-muted-foreground">{copy.empty.text}</p>
      <Button asChild className="mt-2">
        <Link href={copy.empty.cta.href}>{copy.empty.cta.label}</Link>
      </Button>
    </div>
  );
}
