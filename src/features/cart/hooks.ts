"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";

import { freeDeliverySubtotal } from "../checkout/delivery";
import { useQuickViewStore } from "../catalog/quick-view-store";
import { useSearchStore } from "../search/store";
import { useCartDrawerStore } from "./drawer-store";
import { cartKeys } from "./keys";
import { useCartStore } from "./store";
import type { CartDetails, CartItem } from "./types";

async function fetchCartDetails(
  ids: string[],
  signal?: AbortSignal,
): Promise<CartDetails> {
  const res = await fetch(`/api/cart?ids=${ids.join(",")}`, { signal });
  if (!res.ok) throw new Error(`Cart failed (${res.status})`);
  return res.json();
}

/** A cart line joined with its live details. */
export type CartRow = {
  variantId: string;
  quantity: number;
  /** Null while loading, or when the variant is gone or inactive. */
  item: CartItem | null;
  loading: boolean;
};

/**
 * Cart lines with live price and stock from `/api/cart`. The subtotal counts
 * only lines that can be bought (found, in stock, quantity within stock);
 * `freeDeliverySubtotal` only those of the types that earn free delivery;
 * `blocked` is true when any line needs attention before checkout.
 */
export function useCart() {
  const lines = useCartStore(useShallow((s) => s.lines));
  const ids = useMemo(() => lines.map((l) => l.variantId).sort(), [lines]);

  const query = useQuery({
    queryKey: cartKeys.details(ids),
    queryFn: ({ signal }) => fetchCartDetails(ids, signal),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });

  return useMemo(() => {
    const byId = new Map(
      query.data?.items.map((item) => [item.variantId, item]),
    );
    // A line missing from placeholder data (the previous cart) was just
    // added: it is loading, not unavailable.
    const settled = query.data !== undefined && !query.isPlaceholderData;
    const rows: CartRow[] = lines.map((l) => {
      const item = byId.get(l.variantId) ?? null;
      return { ...l, item, loading: !item && !settled };
    });
    const problem = (r: CartRow) =>
      !r.item || r.item.stock <= 0 || r.quantity > r.item.stock;
    const buyable = rows.flatMap((r) =>
      problem(r)
        ? []
        : {
            productType: r.item!.product.type,
            price: r.item!.price,
            quantity: r.quantity,
          },
    );
    return {
      rows,
      loaded: query.data !== undefined,
      isError: query.isError,
      refetch: query.refetch,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: rows.reduce(
        (sum, r) => (problem(r) ? sum : sum + r.item!.price * r.quantity),
        0,
      ),
      // What offers take off the subtotal (create_order's discount_lkr).
      savings: rows.reduce(
        (sum, r) =>
          problem(r)
            ? sum
            : sum + (r.item!.listPrice - r.item!.price) * r.quantity,
        0,
      ),
      freeDeliveryThreshold: query.data?.freeDeliveryThreshold,
      freeDeliveryTypes: query.data?.freeDeliveryTypes,
      freeDeliverySubtotal: freeDeliverySubtotal(
        buyable,
        query.data?.freeDeliveryTypes ?? [],
      ),
      blocked: rows.some(problem),
    };
  }, [
    lines,
    query.data,
    query.isPlaceholderData,
    query.isError,
    query.refetch,
  ]);
}

/**
 * How many of these variants are in the cart (0 = none). Always 0 on the
 * server and the first render: the cart rehydrates after mount.
 */
export function useCartQuantity(variantIds: readonly string[]) {
  return useCartStore((s) =>
    s.lines.reduce(
      (n, l) => (variantIds.includes(l.variantId) ? n + l.quantity : n),
      0,
    ),
  );
}

/** Opens the cart drawer, closing the quick view or search popup. */
export function openCart() {
  useQuickViewStore.getState().setOpen(false);
  useSearchStore.getState().setOpen(false);
  useCartDrawerStore.getState().setOpen(true);
}

/** Adds a variant and opens the cart drawer (see `openCart`). */
export function useAddToCart() {
  const add = useCartStore((s) => s.add);
  return useCallback(
    (variantId: string, quantity = 1) => {
      add(variantId, quantity);
      openCart();
    },
    [add],
  );
}
