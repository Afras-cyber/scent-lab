import type { DeliverySettings, DeliveryZone } from "../catalog/types";

export type CheckoutDeliveryMethod = "courier" | "flash";

/**
 * Whether Flash delivery can be picked: switched on by staff and enabled for
 * the district. `null` when no district is chosen yet.
 */
export function flashAvailability(
  settings: DeliverySettings,
  zone: DeliveryZone | undefined,
): boolean | null {
  if (!settings.flash.enabled) return false;
  return zone ? zone.flashAvailable : null;
}

/**
 * The delivery fee the checkout shows, mirroring `create_order` (which has the
 * final say): Flash is free (the customer pays the rider), courier is the
 * district's fee unless free delivery is on and the subtotal reaches it.
 * `null` when the courier fee depends on a district that isn't chosen yet.
 */
export function deliveryFee({
  method,
  zone,
  subtotal,
  freeDeliveryThreshold,
}: {
  method: CheckoutDeliveryMethod;
  zone: DeliveryZone | undefined;
  subtotal: number;
  freeDeliveryThreshold: number | null;
}): number | null {
  if (method === "flash") return 0;
  if (freeDeliveryThreshold !== null && subtotal >= freeDeliveryThreshold) {
    return 0;
  }
  return zone ? zone.fee : null;
}
