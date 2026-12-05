"use client";

import { create } from "zustand";

type OrderSearchStore = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

/** Open state of the order search popup, shared by every search trigger. */
export const useOrderSearchStore = create<OrderSearchStore>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
