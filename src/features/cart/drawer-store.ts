"use client";

import { create } from "zustand";

type CartDrawerStore = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

/** Open state of the cart drawer, shared by the header, bottom nav and Add to Cart buttons. */
export const useCartDrawerStore = create<CartDrawerStore>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
