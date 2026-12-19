"use client";

import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";

type AlertSettings = {
  /** Chime when a new order arrives. */
  sound: boolean;
  setSound: (sound: boolean) => void;
  /**
   * This device has Web Push on, so the service worker shows the computer
   * notification and the open tab doesn't. Read from the browser, not stored.
   */
  push: boolean;
  setPush: (push: boolean) => void;
};

// Storage can be blocked (private windows, cleared site data); the chime
// then just stays on for this page load.
const safeStorage: StateStorage = {
  getItem: (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  },
  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
    } catch {}
  },
};

/** Each person's alert choices, kept on their device. */
export const useAlertSettings = create<AlertSettings>()(
  persist(
    (set) => ({
      sound: true,
      setSound: (sound) => set({ sound }),
      push: false,
      setPush: (push) => set({ push }),
    }),
    {
      name: "ayad:admin-alerts",
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ sound }) => ({ sound }),
    },
  ),
);
