"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { commerceConfig } from "@/config";

// The cart keeps only variant ids and quantities (spec §10.1). Names, prices
// and stock are fetched from the server, and `create_order` recomputes every
// total, so nothing stored here is trusted.

export type CartLine = { variantId: string; quantity: number };

type CartStore = {
  lines: CartLine[];
  add: (variantId: string, quantity?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
};

const { maxQtyPerLine, maxLinesPerOrder } = commerceConfig;

function clampQty(quantity: number) {
  return Math.max(0, Math.min(maxQtyPerLine, Math.floor(quantity)));
}

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      lines: [],
      add: (variantId, quantity = 1) =>
        set(({ lines }) => {
          if (lines.some((l) => l.variantId === variantId)) {
            return {
              lines: lines.map((l) =>
                l.variantId === variantId
                  ? { ...l, quantity: clampQty(l.quantity + quantity) }
                  : l,
              ),
            };
          }
          if (lines.length >= maxLinesPerOrder) return { lines };
          return {
            lines: [...lines, { variantId, quantity: clampQty(quantity) }],
          };
        }),
      setQuantity: (variantId, quantity) =>
        set(({ lines }) => ({
          lines: lines
            .map((l) =>
              l.variantId === variantId
                ? { ...l, quantity: clampQty(quantity) }
                : l,
            )
            .filter((l) => l.quantity > 0),
        })),
      remove: (variantId) =>
        set(({ lines }) => ({
          lines: lines.filter((l) => l.variantId !== variantId),
        })),
      clear: () => set({ lines: [] }),
    }),
    {
      name: "ayad-cart",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Rehydrated by <CartDrawer> after mount, so the server HTML and the
      // first client render agree (empty cart).
      skipHydration: true,
      partialize: ({ lines }) => ({ lines }),
    },
  ),
);

/** Total number of items (sum of quantities). */
export function useCartCount() {
  return useCartStore((s) => s.lines.reduce((n, l) => n + l.quantity, 0));
}

/**
 * False until the saved cart is loaded from localStorage (after the first
 * render), so pages can tell "empty" from "not loaded yet".
 */
export function useCartHydrated() {
  return useSyncExternalStore(
    (onChange) => useCartStore.persist.onFinishHydration(onChange),
    () => useCartStore.persist.hasHydrated(),
    () => false,
  );
}
