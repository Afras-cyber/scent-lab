"use client";

import type { DeliverySettings, DeliveryZone } from "@/features/catalog/types";

import { flashAvailability } from "./delivery";
import { checkoutFields, type CheckoutFormValues } from "./schemas";

// "Save my details for next time": the customer's checkout details in this
// browser's localStorage, never on our servers. Storage can be missing or
// throw (private mode, blocked site data), so every access is guarded and
// checkout works without it. Never log what is stored here.

const STORAGE_KEY = "ayad:checkout-details";
const VERSION = 1;

/** What is remembered: not the notes (one order's), slip or terms. */
const SAVED_FIELDS = [
  "name",
  "phone",
  "whatsappSame",
  "whatsapp",
  "email",
  "district",
  "city",
  "address",
  "deliveryMethod",
  "paymentMethod",
] as const satisfies readonly (keyof CheckoutFormValues)[];

export type SavedDetails = Partial<
  Pick<CheckoutFormValues, (typeof SAVED_FIELDS)[number]>
>;

/**
 * The saved details that still fit the shop's settings, or `null`. Each field
 * is checked with the checkout schema and dropped alone when it fails; a
 * district that is no longer offered is dropped, Flash falls back to courier
 * where it's gone, and Cash on Delivery is cleared with Flash.
 */
export function loadSavedDetails(
  zones: readonly DeliveryZone[],
  settings: DeliverySettings,
): SavedDetails | null {
  let parsed: unknown;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    (parsed as { v?: unknown }).v !== VERSION
  ) {
    return null;
  }
  const stored = parsed as Record<string, unknown>;

  const details: Record<string, unknown> = {};
  for (const key of SAVED_FIELDS) {
    const result = checkoutFields.shape[key].safeParse(stored[key]);
    if (result.success) details[key] = result.data;
  }
  const saved = details as SavedDetails;

  const zone = zones.find((z) => z.district === saved.district);
  if (!zone) delete saved.district;
  if (
    saved.deliveryMethod === "flash" &&
    flashAvailability(settings, zone) !== true
  ) {
    saved.deliveryMethod = "courier";
  }
  if (saved.paymentMethod === "cod" && saved.deliveryMethod === "flash") {
    delete saved.paymentMethod;
  }

  return Object.keys(saved).length > 0 ? saved : null;
}

/** Remembers the details of an order just placed, replacing older ones. */
export function saveDetails(values: CheckoutFormValues) {
  const stored: Record<string, unknown> = { v: VERSION };
  for (const key of SAVED_FIELDS) stored[key] = values[key];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {
    // Storage unavailable; the details just aren't remembered.
  }
}

export function forgetDetails() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing stored, or storage unavailable.
  }
}
